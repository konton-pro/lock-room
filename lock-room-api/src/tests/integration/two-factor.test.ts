import { beforeAll, describe, expect, it } from "bun:test";
import { randomBytes } from "node:crypto";
import * as opaque from "@serenity-kit/opaque";
import { eq, sql } from "drizzle-orm";
import { db } from "@database/index";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { twoFactor } from "@schema/two-factor.schema";
import { opaqueFlows } from "@schema/opaque-flows.schema";
import { cryptoConfig } from "@configs/crypto.config";
import { opaqueConfig } from "@configs/opaque.config";
import { decrypt } from "@plugins/crypto/server-crypto/server-crypto.helpers";
import { currentStep, totpCode } from "@plugins/crypto/totp/totp.helpers";
import { app } from "@/index";
import { dbTransaction } from "@tests/helpers/database/db-transaction";
import { UserFactory } from "@tests/factories/user/user.factory";
import { authHelper } from "@tests/helpers/modules/auth.helper";
import {
  client,
  credential,
  hex,
  keyStretching,
  login,
  nextHost,
  recovery,
  register,
} from "@tests/helpers/modules/opaque.helper";

const PASSWORD = "correct horse";
type Api = ReturnType<typeof client>;

const reauth = async (api: Api, password = PASSWORD) => {
  const start = opaque.client.startLogin({ password });
  const res = await api.post("/v2/auth/reauth/start", {
    startLoginRequest: start.startLoginRequest,
  });
  const { flowId, loginResponse } = await res.json();
  const result = opaque.client.finishLogin({
    clientLoginState: start.clientLoginState,
    loginResponse,
    password,
    keyStretching,
  });
  return api.post("/v2/auth/reauth/finish", {
    flowId,
    finishLoginRequest: result?.finishLoginRequest ?? start.startLoginRequest,
  });
};

const signIn = async (email: string, api = client(), password = PASSWORD) => {
  const result = await login(api, email, password);
  if (result.legacy) throw new Error("expected OPAQUE");
  return { api, finish: result.finish };
};

const account = async () => {
  const email = `otp-${hex().slice(0, 8)}@example.com`;
  const { body } = await register(client(), email, PASSWORD);
  const { api, finish } = await signIn(email);
  expect(finish.status).toBe(200);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return {
    api,
    email,
    userId: user!.id,
    recoveryKeyHash: body.recoveryKeyHash,
  };
};

const rowOf = async (userId: number) => {
  const [row] = await db
    .select()
    .from(twoFactor)
    .where(eq(twoFactor.userId, userId));
  return row;
};

const codesFor = async (userId: number) => {
  const row = (await rowOf(userId))!;
  const secret = decrypt(row.secret, row.secretIv, row.secretTag);
  return [0, -1, 1].map((offset) => totpCode(secret, currentStep() + offset));
};

const codeFor = async (userId: number) => (await codesFor(userId))[0]!;

const wrongCode = async (userId: number) => {
  const valid = await codesFor(userId);
  return ["000000", "111111", "222222", "333333"].find(
    (code) => !valid.includes(code),
  )!;
};

// Forget the last used step so the test does not wait 30 seconds.
const allowReuse = (userId: number) =>
  db
    .update(twoFactor)
    .set({ lastUsedStep: 0 })
    .where(eq(twoFactor.userId, userId));

const protectedAccount = async () => {
  const owner = await account();
  const { reauthId } = await (await reauth(owner.api)).json();
  const setup = await owner.api.post("/v2/auth/two-factor/setup", { reauthId });
  expect(setup.status).toBe(200);
  const enabled = await owner.api.post("/v2/auth/two-factor/enable", {
    code: await codeFor(owner.userId),
  });
  expect(enabled.status).toBe(200);
  const { backupCodes } = (await enabled.json()) as { backupCodes: string[] };
  return { ...owner, backupCodes };
};

const challenge = async (email: string) => {
  const { api, finish } = await signIn(email);
  expect(finish.status).toBe(200);
  const body = await finish.json();
  expect(body).toEqual({
    twoFactorRequired: true,
    flowId: expect.any(String),
  });
  expect(api.cookie()).toBe("");
  return {
    api,
    flowId: body.flowId as string,
    submit: (code: string) =>
      api.post("/v2/auth/login/two-factor", { flowId: body.flowId, code }),
  };
};

const status = async (api: Api) => {
  const res = await app.handle(
    new Request("http://localhost/v2/auth/two-factor", {
      headers: {
        cookie: api.cookie(),
        "x-forwarded-for": api.ip,
        "user-agent": "lock-room-tests/1.0",
      },
    }),
  );
  expect(res.status).toBe(200);
  return res.json();
};

beforeAll(async () => {
  await opaque.ready;
  opaqueConfig.serverSetup ||= opaque.server.createSetup();
  if (cryptoConfig.masterKey.length !== 32)
    cryptoConfig.masterKey = randomBytes(32);
});

describe("Verificação em duas etapas", () => {
  dbTransaction();

  it("só ativa após senha mestra e um código válido", async () => {
    const { api, email, userId } = await account();
    expect(await status(api)).toEqual({ enabled: false, backupCodesLeft: 0 });

    expect((await reauth(api, "wrong horse")).status).toBe(403);
    const forged = await api.post("/v2/auth/two-factor/setup", {
      reauthId: crypto.randomUUID(),
    });
    expect(forged.status).toBe(401);

    const { reauthId } = await (await reauth(api)).json();
    const setup = await api.post("/v2/auth/two-factor/setup", { reauthId });
    expect(setup.headers.get("cache-control")).toBe("no-store");
    const { secret, uri } = await setup.json();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(uri).toContain(secret);
    expect((await rowOf(userId))!.secret.toString("latin1")).not.toContain(
      secret,
    );
    const reused = await api.post("/v2/auth/two-factor/setup", { reauthId });
    expect(reused.status).toBe(401);

    // A pending setup does not change the sign-in.
    const before = await signIn(email, client(api.ip));
    expect((await before.finish.json()).accountId).toBeString();

    const wrong = await before.api.post("/v2/auth/two-factor/enable", {
      code: await wrongCode(userId),
    });
    expect(wrong.status).toBe(403);
    expect((await rowOf(userId))!.enabledAt).toBeNull();

    await db.insert(userSessions).values({
      userId,
      client: "extension",
      sessionIdHash: hex(),
      ipSubnet: "unknown",
      userAgentHash: hex(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    const enabled = await before.api.post("/v2/auth/two-factor/enable", {
      code: await codeFor(userId),
    });
    // The extension signed in without a code, so it has to sign in again.
    const sessions = await db
      .select({ client: userSessions.client })
      .from(userSessions)
      .where(eq(userSessions.userId, userId));
    expect(sessions).toEqual([{ client: "web" }]);
    const { backupCodes } = await enabled.json();
    expect(new Set(backupCodes).size).toBe(10);
    expect((await rowOf(userId))!.backupCodeHashes).toHaveLength(10);
    expect(await status(before.api)).toEqual({
      enabled: true,
      backupCodesLeft: 10,
    });
  });

  it("não ativa pela metade quando não consegue encerrar a extensão", async () => {
    const { api, userId } = await account();
    const { reauthId } = await (await reauth(api)).json();
    await api.post("/v2/auth/two-factor/setup", { reauthId });
    await db.insert(userSessions).values({
      userId,
      client: "extension",
      sessionIdHash: hex(),
      ipSubnet: "unknown",
      userAgentHash: hex(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    // Rolled back with the rest of the test.
    await db.execute(sql`CREATE FUNCTION refuse_delete() RETURNS trigger
      LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$`);
    await db.execute(sql`CREATE TRIGGER refuse_delete BEFORE DELETE
      ON user_sessions FOR EACH ROW EXECUTE FUNCTION refuse_delete()`);
    const failed = await api.post("/v2/auth/two-factor/enable", {
      code: await codeFor(userId),
    });
    expect(failed.status).toBe(500);
    expect((await rowOf(userId))!.enabledAt).toBeNull();
  });

  it("não entrega sessão nem chave do cofre antes do código, e não aceita repetição", async () => {
    const { email, userId } = await protectedAccount();
    const used = await codeFor(userId);
    const first = await challenge(email);
    // The code that enabled two-factor was already spent.
    expect((await first.submit(used)).status).toBe(403);
    expect(first.api.cookie()).toBe("");

    await allowReuse(userId);
    const code = await codeFor(userId);
    const signedIn = await first.submit(code);
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toMatchObject({
      name: "Ada",
      wrappedVaultKey: expect.any(String),
    });
    expect(first.api.cookie()).not.toBe("");

    const replayed = await challenge(email);
    expect((await replayed.submit(code)).status).toBe(403);
    expect(
      (
        await client().post("/v2/auth/login/two-factor", {
          flowId: first.flowId,
          code,
        })
      ).status,
    ).toBe(401);
  });

  it("aceita cada código de backup uma única vez, com ou sem hífen", async () => {
    const { email, userId, backupCodes } = await protectedAccount();
    const [first, second] = backupCodes as [string, string];
    expect((await (await challenge(email)).submit(first)).status).toBe(200);
    expect((await (await challenge(email)).submit(first)).status).toBe(403);
    const typed = second.replace("-", " ").toLowerCase();
    expect((await (await challenge(email)).submit(typed)).status).toBe(200);
    expect((await rowOf(userId))!.backupCodeHashes).toHaveLength(8);
  });

  it("bloqueia a conta após cinco erros, mesmo trocando de IP e de desafio", async () => {
    const { email, userId, backupCodes } = await protectedAccount();
    const wrong = await wrongCode(userId);
    for (let attempt = 0; attempt < 5; attempt++)
      expect((await (await challenge(email)).submit(wrong)).status).toBe(403);
    const next = await challenge(email);
    const locked = await next.submit(backupCodes[0]!);
    expect(locked.status).toBe(429);
    const { retryAfterSeconds } = await locked.json();
    expect(retryAfterSeconds).toBeGreaterThan(14 * 60);
    expect(retryAfterSeconds).toBeLessThanOrEqual(15 * 60);
    expect(next.api.cookie()).toBe("");

    await db
      .update(twoFactor)
      .set({ lockedUntil: new Date(Date.now() - 1000) })
      .where(eq(twoFactor.userId, userId));
    expect((await next.submit(backupCodes[0]!)).status).toBe(200);
    expect((await rowOf(userId))!.failedAttempts).toBe(0);
  });

  it("aumenta o bloqueio a cada repetição e avisa o dono dos erros", async () => {
    const { email, userId, backupCodes } = await protectedAccount();
    const { submit } = await challenge(email);
    const wrong = await wrongCode(userId);
    const lockMinutes = async () => {
      for (let attempt = 0; attempt < 5; attempt++)
        expect((await submit(wrong)).status).toBe(403);
      const { lockedUntil } = (await rowOf(userId))!;
      await db
        .update(twoFactor)
        .set({ lockedUntil: new Date(Date.now() - 1000) })
        .where(eq(twoFactor.userId, userId));
      return Math.round((lockedUntil!.getTime() - Date.now()) / 60_000);
    };
    expect(await lockMinutes()).toBe(15);
    expect(await lockMinutes()).toBe(60);
    expect(await lockMinutes()).toBe(24 * 60);
    expect(await lockMinutes()).toBe(24 * 60);

    expect((await submit(wrong)).status).toBe(403);
    const signedIn = await submit(backupCodes[0]!);
    expect(signedIn.status).toBe(200);
    expect((await signedIn.json()).failedCodes).toBe(21);
    expect(await rowOf(userId)).toMatchObject({
      failedAttempts: 0,
      lockCount: 0,
      lockedUntil: null,
    });
    const next = await (await challenge(email)).submit(backupCodes[1]!);
    expect((await next.json()).failedCodes).toBe(0);
  });

  it("recusa desafio expirado ou de outra etapa", async () => {
    const { email, backupCodes } = await protectedAccount();
    const late = await challenge(email);
    await db
      .update(opaqueFlows)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(opaqueFlows.id, late.flowId));
    expect((await late.submit(backupCodes[0]!)).status).toBe(401);

    // A login flow whose password step was not finished is not a challenge.
    const start = await client().post("/v2/auth/login/start", {
      email,
      startLoginRequest: opaque.client.startLogin({ password: "x" })
        .startLoginRequest,
    });
    const { flowId } = await start.json();
    const skipped = await client().post("/v2/auth/login/two-factor", {
      flowId,
      code: backupCodes[0],
    });
    expect(skipped.status).toBe(401);
  });

  it("exige um código para trocar os códigos de backup e para desativar", async () => {
    const { api, email, userId, backupCodes } = await protectedAccount();
    const wrong = await api.post("/v2/auth/two-factor/disable", {
      code: await wrongCode(userId),
    });
    expect(wrong.status).toBe(403);

    const replaced = await api.post("/v2/auth/two-factor/backup-codes", {
      code: backupCodes[0],
    });
    const next = (await replaced.json()).backupCodes as string[];
    expect(next).toHaveLength(10);
    expect(
      (await (await challenge(email)).submit(backupCodes[1]!)).status,
    ).toBe(403);

    const signedIn = await challenge(email);
    expect((await signedIn.submit(next[0]!)).status).toBe(200);
    const disabled = await signedIn.api.post("/v2/auth/two-factor/disable", {
      code: next[1],
    });
    expect(disabled.status).toBe(204);
    expect(await rowOf(userId)).toBeUndefined();
    const plain = await signIn(email);
    expect((await plain.finish.json()).accountId).toBeString();
  });

  it("não deixa reiniciar a configuração com 2FA ativo", async () => {
    const { api, userId } = await protectedAccount();
    const before = await rowOf(userId);
    const { reauthId } = await (await reauth(api)).json();
    const again = await api.post("/v2/auth/two-factor/setup", { reauthId });
    expect(again.status).toBe(409);
    expect(await rowOf(userId)).toEqual(before!);
  });

  it("o reset com a recovery key desativa o 2FA", async () => {
    const { email, userId, recoveryKeyHash } = await protectedAccount();
    const api = client();
    const reg = opaque.client.startRegistration({ password: "brand new pw" });
    const start = await api.post("/v2/recovery/reset/start", {
      email,
      recoveryKeyHash,
      registrationRequest: reg.registrationRequest,
    });
    expect(await rowOf(userId)).toBeDefined();
    const { flowId, registrationResponse } = await start.json();
    const { registrationRecord } = opaque.client.finishRegistration({
      clientRegistrationState: reg.clientRegistrationState,
      registrationResponse,
      password: "brand new pw",
      keyStretching,
    });
    const finish = await api.post("/v2/recovery/reset/finish", {
      flowId,
      vaultVersion: null,
      ...credential(registrationRecord),
      ...recovery(),
    });
    expect(finish.status).toBe(204);
    expect(await rowOf(userId)).toBeUndefined();
    const { finish: signedIn } = await signIn(email, client(), "brand new pw");
    expect((await signedIn.json()).accountId).toBeString();
  });

  it("uma sessão aberta não troca a recovery key", async () => {
    const { api } = await protectedAccount();
    const res = await api.post("/recovery", {
      encryptedPayload: "AAAA",
      iv: "AAAA",
      tag: "AAAA",
      recoveryKeyHash: hex(),
    });
    expect(res.status).toBe(404);
  });

  it("não fica disponível para contas v1", async () => {
    const [legacy] = await new UserFactory().create();
    const ip = `203.0.113.${150 + nextHost()}`;
    const api = client(ip);
    api.useCookie(await authHelper.getSessionCookie(legacy!, { ip }));
    const setup = await api.post("/v2/auth/two-factor/setup", {
      reauthId: crypto.randomUUID(),
    });
    expect(setup.status).toBe(409);
  });
});
