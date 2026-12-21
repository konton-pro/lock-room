import { beforeAll, describe, expect, it } from "bun:test";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import * as opaque from "@serenity-kit/opaque";
import { app } from "@/index";
import { db } from "@database/index";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { recoveryKeys } from "@schema/recovery-keys.schema";
import { vault } from "@schema/vault.schema";
import { opaqueFlows } from "@schema/opaque-flows.schema";
import { opaqueConfig } from "@configs/opaque.config";
import { dbTransaction } from "@tests/helpers/database/db-transaction";
import { UserFactory } from "@tests/factories/user/user.factory";
import { VaultFactory } from "@tests/factories/vault/vault.factory";
import { authHelper } from "@tests/helpers/modules/auth.helper";

const keyStretching = {
  "argon2id-custom": { iterations: 1, memory: 8, parallelism: 1 },
} as const;
const encoded = (n: number) => randomBytes(n).toString("base64");
const hex = () => randomBytes(32).toString("hex");
let host = 10;

const client = (ip = `198.51.100.${host++}`) => {
  let cookie = "";
  const post = async (path: string, body: unknown) => {
    const res = await app.handle(
      new Request("http://localhost" + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
          "user-agent": "lock-room-tests/1.0",
          ...(cookie && { cookie }),
        },
        body: JSON.stringify(body),
      }),
    );
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0] ?? "";
    return res;
  };
  return {
    post,
    useCookie: (value: string) => (cookie = value),
    cookie: () => cookie,
  };
};

const credential = (registrationRecord: string) => ({
  registrationRecord,
  wrappedVaultKey: encoded(80),
  wrappedVaultKeyIv: encoded(12),
});

const recovery = () => ({
  recoveryEncryptedPayload: encoded(64),
  recoveryIv: encoded(12),
  recoveryTag: encoded(16),
});

const register = async (
  api: ReturnType<typeof client>,
  email: string,
  password: string,
) => {
  const { clientRegistrationState, registrationRequest } =
    opaque.client.startRegistration({ password });
  const start = await api.post("/v2/auth/register/start", {
    email,
    registrationRequest,
  });
  expect(start.status).toBe(200);
  const { flowId, accountId, registrationResponse } = await start.json();
  const { registrationRecord, exportKey } = opaque.client.finishRegistration({
    clientRegistrationState,
    registrationResponse,
    password,
    keyStretching,
  });
  const body = {
    flowId,
    name: "Ada",
    ...credential(registrationRecord),
    ...recovery(),
    recoveryKeyHash: hex(),
  };
  const finish = await api.post("/v2/auth/register/finish", body);
  return { finish, accountId, exportKey, body };
};

const login = async (
  api: ReturnType<typeof client>,
  email: string,
  password: string,
) => {
  const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
    password,
  });
  const start = await api.post("/v2/auth/login/start", {
    email,
    startLoginRequest,
  });
  const started = await start.json();
  if (started.legacy) return { legacy: true as const };
  const result = opaque.client.finishLogin({
    clientLoginState,
    loginResponse: started.loginResponse,
    password,
    keyStretching,
  });
  const finishLoginRequest =
    result?.finishLoginRequest ??
    opaque.client.startLogin({ password }).startLoginRequest;
  const finish = await api.post("/v2/auth/login/finish", {
    flowId: started.flowId,
    finishLoginRequest,
  });
  return {
    legacy: false as const,
    clientAccepted: !!result,
    exportKey: result?.exportKey,
    finish,
    replay: () =>
      api.post("/v2/auth/login/finish", {
        flowId: started.flowId,
        finishLoginRequest,
      }),
  };
};

const userByEmail = async (email: string) => {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user!;
};

const upgrade = async (
  api: ReturnType<typeof client>,
  password: string,
  confirmation = password,
) => {
  const reg = opaque.client.startRegistration({ password });
  const start = await api.post("/v2/auth/upgrade/start", {
    registrationRequest: reg.registrationRequest,
  });
  expect(start.status).toBe(200);
  const { flowId, registrationResponse } = await start.json();
  const { registrationRecord } = opaque.client.finishRegistration({
    clientRegistrationState: reg.clientRegistrationState,
    registrationResponse,
    password,
    keyStretching,
  });
  const verifyLogin = opaque.client.startLogin({ password: confirmation });
  const verify = await api.post("/v2/auth/upgrade/verify", {
    flowId,
    ...credential(registrationRecord),
    startLoginRequest: verifyLogin.startLoginRequest,
  });
  expect(verify.status).toBe(200);
  const { loginResponse } = await verify.json();
  const confirmed = opaque.client.finishLogin({
    clientLoginState: verifyLogin.clientLoginState,
    loginResponse,
    password: confirmation,
    keyStretching,
  });
  const finishLoginRequest =
    confirmed?.finishLoginRequest ??
    opaque.client.startLogin({ password }).startLoginRequest;
  const commit = () =>
    api.post("/v2/auth/upgrade/commit", { flowId, finishLoginRequest });
  return { commit, clientAccepted: !!confirmed };
};

const legacyAccount = async () => {
  const [account] = await new UserFactory().create();
  const ip = `203.0.113.${150 + host++}`;
  const api = client(ip);
  api.useCookie(await authHelper.getSessionCookie(account!, { ip }));
  return { account: account!, api };
};

const v2Change = async () => {
  const email = `cy-${hex().slice(0, 8)}@example.com`;
  const api = client();
  const { accountId } = await register(api, email, "correct horse");
  const signedIn = await login(api, email, "correct horse");
  if (signedIn.legacy) throw new Error("expected OPAQUE");
  expect(signedIn.finish.status).toBe(200);
  await new VaultFactory().setCount(2).create(accountId);

  const reauth = async (password: string) => {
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
    const next = opaque.client.startRegistration({ password: "new horse" });
    const finish = await api.post("/v2/auth/reauth/finish", {
      flowId,
      finishLoginRequest: result?.finishLoginRequest ?? start.startLoginRequest,
      registrationRequest: next.registrationRequest,
    });
    return { finish, next };
  };

  const begin = async () => {
    const { finish, next } = await reauth("correct horse");
    expect(finish.status).toBe(200);
    const { reauthId, registrationResponse } = await finish.json();
    const prepared = await api.post("/v2/auth/change-password/prepare", {
      reauthId,
    });
    expect(prepared.status).toBe(200);
    const { changeId, entries } = await prepared.json();
    const { registrationRecord } = opaque.client.finishRegistration({
      clientRegistrationState: next.clientRegistrationState,
      registrationResponse,
      password: "new horse",
      keyStretching,
    });
    const body = {
      changeId,
      reauthId,
      ...credential(registrationRecord),
      ...recovery(),
      recoveryKeyHash: hex(),
      entries: (entries as { cuid: string; version: string }[]).map(
        ({ cuid, version }) => ({
          cuid,
          version,
          data: {
            encryptedHeader: encoded(64),
            encryptedBody: encoded(64),
            clientIv: encoded(12),
            clientHeaderIv: encoded(12),
          },
        }),
      ),
    };
    return { changeId, body };
  };

  return { api, email, reauth, begin };
};

beforeAll(async () => {
  await opaque.ready;
  opaqueConfig.serverSetup ||= opaque.server.createSetup();
});

describe("OPAQUE v2 auth", () => {
  dbTransaction();

  it("registra e entra sem enviar a senha, com export_key estável", async () => {
    const email = `ada-${hex().slice(0, 8)}@example.com`;
    const api = client();
    const { finish, accountId, exportKey, body } = await register(
      api,
      email,
      "correct horse",
    );
    expect(finish.status).toBe(201);
    const user = await userByEmail(email);
    expect(user).toMatchObject({
      cuid: accountId,
      authVersion: 2,
      password: null,
      encryptedMasterKey: null,
      opaqueRecord: body.registrationRecord,
    });

    const result = await login(api, email, "correct horse");
    expect(result.legacy).toBe(false);
    if (result.legacy) return;
    expect(result.finish.status).toBe(200);
    expect(result.exportKey).toBe(exportKey);
    expect(await result.finish.json()).toEqual({
      accountId,
      name: "Ada",
      vaultVersion: null,
      wrappedVaultKey: body.wrappedVaultKey,
      wrappedVaultKeyIv: body.wrappedVaultKeyIv,
    });
    expect(api.cookie()).not.toBe("");
    expect((await result.replay()).status).toBe(401);
  });

  it("recusa senha errada, conta inexistente e e-mail duplicado", async () => {
    const email = `bob-${hex().slice(0, 8)}@example.com`;
    const api = client();
    await register(api, email, "correct horse");

    const wrong = await login(api, email, "wrong horse");
    if (wrong.legacy) throw new Error("expected OPAQUE");
    expect(wrong.clientAccepted).toBe(false);
    expect(wrong.finish.status).toBe(401);

    const unknown = await login(client(), "nobody@example.com", "x".repeat(9));
    if (unknown.legacy) throw new Error("expected OPAQUE");
    expect(unknown.clientAccepted).toBe(false);
    expect(unknown.finish.status).toBe(401);

    const again = await client().post("/v2/auth/register/start", {
      email,
      registrationRequest: opaque.client.startRegistration({ password: "x" })
        .registrationRequest,
    });
    expect(again.status).toBe(409);

    const legacy = await client().post("/auth/login", {
      email,
      password: "correct horse",
    });
    expect(legacy.status).toBe(401);
  });

  it("migra uma conta v1 mantendo a chave do cofre e encerrando outras sessões", async () => {
    const { account, api } = await legacyAccount();
    const before = await userByEmail(account.email);

    await db.insert(userSessions).values({
      userId: before.id,
      sessionIdHash: hex(),
      ipSubnet: "other",
      userAgentHash: "other",
      expiresAt: new Date(Date.now() + 60_000),
    });

    expect(await login(client(), account.email, account.password)).toEqual({
      legacy: true,
    });

    const flow = await upgrade(api, account.password);
    expect(flow.clientAccepted).toBe(true);
    expect((await flow.commit()).status).toBe(204);

    const after = await userByEmail(account.email);
    expect(after).toMatchObject({
      authVersion: 2,
      password: null,
      encryptedMasterKey: null,
      masterKeySalt: null,
      vaultVersion: before.vaultVersion,
    });
    const sessions = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.userId, after.id));
    expect(sessions).toHaveLength(1);
    expect(
      await db
        .select()
        .from(opaqueFlows)
        .where(eq(opaqueFlows.userId, after.id)),
    ).toHaveLength(0);

    const signedIn = await login(client(), account.email, account.password);
    if (signedIn.legacy) throw new Error("expected OPAQUE");
    expect(signedIn.finish.status).toBe(200);
    expect(
      (
        await client().post("/auth/login", {
          email: account.email,
          password: account.password,
        })
      ).status,
    ).toBe(401);
  });

  it("não migra se a confirmação de senha falhar e não aceita repetição", async () => {
    const { account, api } = await legacyAccount();
    const before = await userByEmail(account.email);
    const flow = await upgrade(api, account.password, "not the password");
    expect(flow.clientAccepted).toBe(false);
    expect((await flow.commit()).status).toBe(403);
    expect((await flow.commit()).status).toBe(401);
    expect(await userByEmail(account.email)).toEqual(before);
  });

  it("não migra se a senha v1 mudar durante a migração", async () => {
    const { account, api } = await legacyAccount();
    const flow = await upgrade(api, account.password);
    await db
      .update(users)
      .set({ password: await Bun.password.hash("changed-elsewhere") })
      .where(eq(users.email, account.email));
    expect((await flow.commit()).status).toBe(409);
    expect((await userByEmail(account.email)).authVersion).toBe(1);
  });

  it("bloqueia o login legado quando a flag está desligada", async () => {
    const [account] = await new UserFactory().create();
    opaqueConfig.legacyLogin = false;
    const res = await client().post("/auth/login", {
      email: account!.email,
      password: account!.password,
    });
    opaqueConfig.legacyLogin = true;
    expect(res.status).toBe(403);
  });

  it("redefine pela recovery key direto para OPAQUE", async () => {
    const { account } = await legacyAccount();
    const user = await userByEmail(account.email);
    const keyHash = hex();
    await db.insert(recoveryKeys).values({
      userId: user.id,
      recoveryKeyHash: keyHash,
      encryptedPayload: randomBytes(64),
      clientIv: randomBytes(12),
      clientTag: randomBytes(16),
      serverIv: randomBytes(12),
      serverTag: randomBytes(16),
    });
    const api = client();
    const reg = opaque.client.startRegistration({ password: "brand new pw" });
    const wrong = await api.post("/v2/recovery/reset/start", {
      email: account.email,
      recoveryKeyHash: hex(),
      registrationRequest: reg.registrationRequest,
    });
    expect(wrong.status).toBe(404);
    const start = await api.post("/v2/recovery/reset/start", {
      email: account.email,
      recoveryKeyHash: keyHash,
      registrationRequest: reg.registrationRequest,
    });
    expect(start.status).toBe(200);
    const { flowId, accountId, registrationResponse } = await start.json();
    expect(accountId).toBe(user.cuid);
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
    const after = await userByEmail(account.email);
    expect(after).toMatchObject({ authVersion: 2, password: null });
    expect(
      await db
        .select()
        .from(userSessions)
        .where(eq(userSessions.userId, after.id)),
    ).toHaveLength(0);
    const signedIn = await login(client(), account.email, "brand new pw");
    if (signedIn.legacy) throw new Error("expected OPAQUE");
    expect(signedIn.finish.status).toBe(200);
  });

  it("troca a senha v2 só após reautenticação OPAQUE", async () => {
    const { api, email, reauth, begin } = await v2Change();
    expect((await reauth("wrong horse")).finish.status).toBe(403);
    const { changeId, body } = await begin();
    expect((await api.post("/v2/auth/change-password", body)).status).toBe(204);
    expect((await userByEmail(email)).vaultVersion).toBe(changeId);

    const old = await login(client(), email, "correct horse");
    if (old.legacy) throw new Error("expected OPAQUE");
    expect(old.finish.status).toBe(401);
    const fresh = await login(client(), email, "new horse");
    if (fresh.legacy) throw new Error("expected OPAQUE");
    expect(fresh.finish.status).toBe(200);
  });

  it("reverte credencial, entradas, recuperação e sessões se uma entrada v2 divergir", async () => {
    const { api, email, begin } = await v2Change();
    const { id } = await userByEmail(email);
    await db.insert(userSessions).values({
      userId: id,
      sessionIdHash: hex(),
      ipSubnet: "other",
      userAgentHash: "other",
      expiresAt: new Date(Date.now() + 60000),
    });
    const state = async () => ({
      user: await db.select().from(users).where(eq(users.id, id)),
      vault: await db
        .select()
        .from(vault)
        .where(eq(vault.userId, id))
        .orderBy(vault.id),
      keys: await db
        .select()
        .from(recoveryKeys)
        .where(eq(recoveryKeys.userId, id)),
      sessions: await db
        .select({ id: userSessions.id })
        .from(userSessions)
        .where(eq(userSessions.userId, id))
        .orderBy(userSessions.id),
    });
    const { body } = await begin();
    const before = await state();
    body.entries[1]!.version = encoded(32);
    expect((await api.post("/v2/auth/change-password", body)).status).toBe(409);
    expect(await state()).toEqual(before);

    const old = await login(client(), email, "correct horse");
    if (old.legacy) throw new Error("expected OPAQUE");
    expect(old.finish.status).toBe(200);
    const fresh = await login(client(), email, "new horse");
    if (fresh.legacy) throw new Error("expected OPAQUE");
    expect(fresh.finish.status).toBe(401);
  });
});
