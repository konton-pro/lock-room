import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  spyOn,
} from "bun:test";
import { createHmac, randomBytes } from "node:crypto";
import * as opaque from "@serenity-kit/opaque";
import { eq } from "drizzle-orm";
import { app } from "@/index";
import { cryptoConfig } from "@configs/crypto.config";
import { extensionConfig } from "@configs/extension.config";
import { opaqueConfig } from "@configs/opaque.config";
import { db } from "@database/index";
import { twoFactor } from "@schema/two-factor.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { users } from "@schema/users.schema";
import {
  MAX_BODY_LENGTH,
  MAX_ENTRIES_PER_MINUTE,
  MAX_HEADER_LENGTH,
} from "@modules/extension/extension.constants";
import { extensionRepository } from "@modules/extension/extension.repository";
import { opaqueService } from "@modules/opaque/opaque.service";
import { twoFactorRepository } from "@modules/two-factor/two-factor.repository";
import { encrypt } from "@plugins/crypto/server-crypto/server-crypto.helpers";
import { hashSessionId } from "@plugins/auth/session/session.hash";
import { currentStep, totpCode } from "@plugins/crypto/totp/totp.helpers";
import { dbTransaction } from "@tests/helpers/database/db-transaction";
import {
  client,
  encoded,
  hex,
  keyStretching,
  login,
  register,
} from "@tests/helpers/modules/opaque.helper";

const PASSWORD = "correct horse";
const ORIGIN = "chrome-extension://abcdefghijklmnopabcdefghijklmnop";
const USER_AGENT = "lock-room-tests/1.0";

type RequestOptions = {
  method?: string;
  body?: unknown;
  version?: string | null;
  token?: string;
  cookie?: string;
  origin?: string | null;
  ip: string;
  userAgent?: string;
};

const send = (path: string, options: RequestOptions) => {
  const { method = "GET", body, token, cookie, ip } = options;
  const origin = options.origin === undefined ? ORIGIN : options.origin;
  return app.handle(
    new Request("http://localhost" + path, {
      method,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": ip,
        "user-agent": options.userAgent ?? USER_AGENT,
        ...(origin && { origin }),
        ...(token && { authorization: `Bearer ${token}` }),
        ...(cookie && { cookie }),
        ...(options.version && { "x-vault-version": options.version }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
};

const extensionLogin = async (email: string, ip: string) => {
  const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
    password: PASSWORD,
  });
  const start = await send("/extension/login/start", {
    method: "POST",
    body: { email, startLoginRequest },
    ip,
  });
  expect(start.status).toBe(200);
  const { flowId, loginResponse } = await start.json();
  const { finishLoginRequest } = opaque.client.finishLogin({
    clientLoginState,
    loginResponse,
    password: PASSWORD,
    keyStretching,
  })!;
  return send("/extension/login/finish", {
    method: "POST",
    body: { flowId, finishLoginRequest },
    ip,
  });
};

const connected = async () => {
  const email = `ext-${hex().slice(0, 8)}@example.com`;
  await register(client(), email, PASSWORD);
  const web = client();
  await login(web, email, PASSWORD);
  const created = await web.post("/vault", {
    encryptedHeader: encoded(32),
    encryptedBody: encoded(64),
    clientIv: encoded(12),
  });
  expect(created.status).toBe(201);
  const { cuid: entry } = await created.json();
  const finish = await extensionLogin(email, web.ip);
  expect(finish.status).toBe(200);
  expect(finish.headers.get("set-cookie")).toBeNull();
  expect(finish.headers.get("cache-control")).toBe("no-store");
  const { token, vaultVersion: version } = (await finish.json()) as {
    token: string;
    vaultVersion: string | null;
  };
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return { email, web, ip: web.ip, token, version, entry, userId: user!.id };
};

type Connected = Awaited<ReturnType<typeof connected>>;
const vaultStatus = async ({ token, ip }: Connected) =>
  (await send("/extension/vault", { token, ip })).status;
const webStatus = async ({ web, ip }: Connected) =>
  (await send("/vault", { cookie: web.cookie(), ip, origin: null })).status;

const newEntry = (fields: Record<string, string> = {}) => ({
  encryptedHeader: encoded(32),
  encryptedBody: encoded(64),
  clientIv: encoded(12),
  clientHeaderIv: encoded(12),
  ...fields,
});
const addEntry = (
  { token, version, ip }: Connected,
  options: Partial<RequestOptions> = {},
) =>
  send("/extension/vault", {
    method: "POST",
    body: newEntry(),
    token,
    version,
    ip,
    ...options,
  });

const enableTwoFactor = async (userId: number) => {
  const secret = randomBytes(20);
  const { encrypted, iv, tag } = encrypt(secret);
  await twoFactorRepository.savePending(userId, {
    secret: encrypted,
    secretIv: iv,
    secretTag: tag,
  });
  await db
    .update(twoFactor)
    .set({ enabledAt: new Date() })
    .where(eq(twoFactor.userId, userId));
  return () => totpCode(secret, currentStep());
};

beforeAll(async () => {
  await opaque.ready;
  opaqueConfig.serverSetup ||= opaque.server.createSetup();
  if (cryptoConfig.masterKey.length !== 32)
    cryptoConfig.masterKey = randomBytes(32);
});

describe("Acesso da extensão", () => {
  const configured = { ...extensionConfig };
  beforeEach(() => {
    extensionConfig.origins = [ORIGIN];
    extensionConfig.accessSecret = "";
  });
  afterAll(() => {
    Object.assign(extensionConfig, configured);
  });
  dbTransaction();

  it("lê o cofre com o próprio token e mantém o site conectado", async () => {
    const session = await connected();
    const { token, ip, entry } = session;
    const list = await send("/extension/vault", { token, ip });
    expect(list.status).toBe(200);
    expect(await list.json()).toMatchObject([{ cuid: entry }]);
    // Chrome may leave Origin out of an extension's GET.
    const item = await send(`/extension/vault/${entry}`, {
      token,
      ip,
      origin: null,
    });
    expect(await item.json()).toHaveProperty("encryptedBody");
    expect(await webStatus(session)).toBe(200);
  });

  it("o token não funciona em nenhuma rota do site", async () => {
    const { token, ip, entry } = await connected();
    const routes = [
      ["GET", "/vault"],
      ["POST", "/vault"],
      ["PATCH", `/vault/${entry}`],
      ["DELETE", `/vault/${entry}`],
      ["GET", "/recovery/status"],
      ["POST", "/v2/auth/reauth/start"],
      ["POST", "/v2/auth/change-password/prepare"],
      ["POST", "/v2/auth/two-factor/disable"],
      ["GET", "/v2/auth/extension"],
      ["DELETE", "/v2/auth/extension"],
    ] as const;
    const statuses = [];
    for (const [method, path] of routes)
      for (const credential of [
        { token },
        { cookie: `lock_room_session=${token}` },
      ]) {
        const body = method === "GET" ? undefined : {};
        const res = await send(path, { method, body, ip, ...credential });
        statuses.push(`${method} ${path} ${res.status}`);
      }
    expect(statuses).toEqual(
      routes.flatMap(([method, path]) =>
        Array(2).fill(`${method} ${path} 401`),
      ),
    );
  });

  it("uma versão anterior da API não aceita o token como sessão do site", async () => {
    const { token, web } = await connected();
    // Releases before the client column find a session by this hash alone.
    const find = (id: string) =>
      db
        .select()
        .from(userSessions)
        .where(eq(userSessions.sessionIdHash, hashSessionId(id)));
    expect(await find(web.cookie().split("=")[1]!)).toHaveLength(1);
    expect(await find(token)).toHaveLength(0);
  });

  it("não conclui sem código um login que começou antes das duas etapas", async () => {
    const session = await connected();
    const loginFinish = opaqueService.loginFinish;
    // Two-factor is turned on right after the password was accepted.
    const spy = spyOn(opaqueService, "loginFinish").mockImplementation(
      async (...args) => {
        const result = await loginFinish(...args);
        await enableTwoFactor(session.userId);
        return result;
      },
    );
    const finish = await extensionLogin(session.email, session.ip);
    spy.mockRestore();
    expect(finish.status).toBe(401);
    expect(await finish.json()).not.toHaveProperty("token");
  });

  it("cria um item que o site também lê", async () => {
    const session = await connected();
    const body = newEntry();
    const res = await addEntry(session, { body });
    expect(res.status).toBe(201);
    const { cuid } = await res.json();
    const seen = await send(`/vault/${cuid}`, {
      cookie: session.web.cookie(),
      ip: session.ip,
      origin: null,
    });
    expect(await seen.json()).toMatchObject(body);
  });

  it("só cria com token, na origem certa e na versão atual do cofre", async () => {
    const session = await connected();
    const attempts = [
      [{ token: undefined }, 401],
      [{ token: undefined, cookie: session.web.cookie() }, 401],
      [{ origin: "https://evil.example" }, 403],
      [{ origin: null }, 403],
      [{ version: "stale" }, 409],
    ] as const;
    for (const [options, status] of attempts)
      expect((await addEntry(session, options)).status).toBe(status);
    const { token, ip } = session;
    const list = await send("/extension/vault", { token, ip });
    expect(await list.json()).toHaveLength(1);
  });

  it("recusa formato antigo, campos extras e itens grandes demais", async () => {
    const session = await connected();
    const iv = encoded(12);
    const { clientHeaderIv: _, ...legacy } = newEntry();
    for (const body of [
      legacy,
      newEntry({ userId: "1" }),
      newEntry({ clientIv: iv, clientHeaderIv: iv }),
      newEntry({ encryptedHeader: "A".repeat(MAX_HEADER_LENGTH + 4) }),
      newEntry({ encryptedBody: "A".repeat(MAX_BODY_LENGTH + 4) }),
    ])
      expect((await addEntry(session, { body })).status).toBe(422);
  });

  it("limita as criações por conta, mesmo com um novo login", async () => {
    const session = await connected();
    for (let i = 0; i < MAX_ENTRIES_PER_MINUTE; i++)
      expect((await addEntry(session)).status).toBe(201);
    const limited = await addEntry(session);
    expect(limited.status).toBe(429);
    expect((await limited.json()).retryAfterSeconds).toBeWithin(1, 61);
    const again = await (
      await extensionLogin(session.email, session.ip)
    ).json();
    const second = { ...session, token: again.token as string };
    expect((await addEntry(second)).status).toBe(429);
    expect(await vaultStatus(second)).toBe(200);
    expect((await addEntry(await connected())).status).toBe(201);
  });

  it("não tem rotas para alterar ou apagar itens", async () => {
    const { token, ip, entry } = await connected();
    for (const [method, path] of [
      ["PATCH", `/extension/vault/${entry}`],
      ["PATCH", `/extension/vault/${entry}/header`],
      ["PUT", `/extension/vault/${entry}`],
      ["DELETE", `/extension/vault/${entry}`],
    ] as const)
      expect((await send(path, { method, body: {}, token, ip })).status).toBe(
        404,
      );
  });

  it("a sessão do site não abre as rotas da extensão", async () => {
    const { web, ip } = await connected();
    const cookie = web.cookie();
    const token = cookie.split("=")[1]!;
    for (const credential of [{}, { cookie }, { token }, { token: "x" }])
      expect(
        (await send("/extension/vault", { ip, ...credential })).status,
      ).toBe(401);
  });

  it("recusa sites e outras extensões", async () => {
    const session = await connected();
    const { token, ip, email } = session;
    const others = [
      "https://evil.example",
      "chrome-extension://ponmlkjihgfedcbaponmlkjihgfedcba",
      `${ORIGIN}.evil.example`,
      "null",
    ];
    for (const origin of others) {
      const read = await send("/extension/vault", { token, ip, origin });
      expect(read.status).toBe(403);
    }
    const { startLoginRequest } = opaque.client.startLogin({
      password: PASSWORD,
    });
    for (const origin of [...others, null]) {
      const start = await send("/extension/login/start", {
        method: "POST",
        body: { email, startLoginRequest },
        ip,
        origin,
      });
      expect(start.status).toBe(403);
    }
    expect(await vaultStatus(session)).toBe(200);
  });

  it("aceita a origem fixa do Firefox e recusa a aleatória", async () => {
    const { token, ip } = await connected();
    const firefox = "moz-extension://lock-room";
    const { startLoginRequest } = opaque.client.startLogin({
      password: PASSWORD,
    });
    const statuses = async (origin: string) => {
      const read = await send("/extension/vault", { token, ip, origin });
      const start = await send("/extension/login/start", {
        method: "POST",
        body: { email: "nobody@example.com", startLoginRequest },
        ip,
        origin,
      });
      return [read.status, start.status];
    };
    expect(await statuses(firefox)).toEqual([403, 403]);
    extensionConfig.origins = [ORIGIN, firefox];
    expect(await statuses(firefox)).toEqual([200, 200]);
    expect(
      await statuses("moz-extension://3f2b8c1e-7a4d-4e0b-9c55-1d2e3f4a5b6c"),
    ).toEqual([403, 403]);
  });

  it("some quando não há extensão configurada", async () => {
    const { token, ip } = await connected();
    extensionConfig.origins = [];
    expect((await send("/extension/vault", { token, ip })).status).toBe(404);
    const start = await send("/extension/login/start", {
      method: "POST",
      body: {},
      ip,
    });
    expect(start.status).toBe(404);
  });

  it("só entrega o cofre a contas liberadas, se o acesso for controlado", async () => {
    const session = await connected();
    const { token, ip, entry } = session;
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId));
    const statuses = async () => [
      await vaultStatus(session),
      (await send(`/extension/vault/${entry}`, { token, ip })).status,
      (await addEntry(session)).status,
    ];
    extensionConfig.accessSecret = "s".repeat(32);
    expect(await statuses()).toEqual([402, 402, 402]);
    expect(await webStatus(session)).toBe(200);
    // Without a valid token, the answer does not tell who has access.
    expect((await send("/extension/vault", { ip })).status).toBe(401);

    await extensionRepository.grantByHand(user!.cuid);
    expect(await statuses()).toEqual([200, 200, 201]);
    await extensionRepository.revoke(user!.cuid);
    expect(await statuses()).toEqual([402, 402, 402]);

    const logout = await send("/extension/logout", {
      method: "POST",
      token,
      ip,
    });
    expect(logout.status).toBe(204);
  });

  it("identifica a conta para o serviço de pagamento sem expor o token", async () => {
    const session = await connected();
    const { token, ip } = session;
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId));
    const request = (options: Partial<RequestOptions> = {}) =>
      send("/extension/access-ticket", {
        method: "POST",
        token,
        ip,
        ...options,
      });
    expect((await request()).status).toBe(404);

    const secret = "s".repeat(32);
    extensionConfig.accessSecret = secret;
    expect((await request({ token: undefined })).status).toBe(401);
    expect((await request({ origin: "https://evil.example" })).status).toBe(
      403,
    );
    const res = await request();
    expect(res.headers.get("cache-control")).toBe("no-store");
    const { ticket } = (await res.json()) as { ticket: string };
    expect(ticket).not.toContain(token);
    const [accountId, expiresAt, signature] = ticket.split(".");
    expect(accountId).toBe(user!.cuid);
    expect(Number(expiresAt) - Date.now() / 1000).toBeWithin(290, 301);
    // The payment service checks exactly this.
    expect(signature).toBe(
      createHmac("sha256", secret)
        .update(`lock-room:extension-access:v1:${accountId}.${expiresAt}`)
        .digest("base64url"),
    );
  });

  it("encerra o token usado em outra rede ou navegador", async () => {
    for (const stolen of [
      { ip: "192.0.2.77" },
      { userAgent: "another-browser/1.0" },
    ]) {
      const session = await connected();
      const { token, ip } = session;
      const res = await send("/extension/vault", { token, ip, ...stolen });
      expect(res.status).toBe(401);
      expect(await vaultStatus(session)).toBe(401);
      expect(await webStatus(session)).toBe(200);
    }
  });

  it("pede o código quando as duas etapas estão ativas", async () => {
    const { email, ip, userId } = await connected();
    const code = await enableTwoFactor(userId);
    const challenge = await (await extensionLogin(email, ip)).json();
    expect(challenge).toEqual({
      twoFactorRequired: true,
      flowId: expect.any(String),
    });
    const submit = (value: string) =>
      send("/extension/login/two-factor", {
        method: "POST",
        body: { flowId: challenge.flowId, code: value },
        ip,
      });
    const right = code();
    const wrong = right === "000000" ? "111111" : "000000";
    expect((await submit(wrong)).status).toBe(403);
    const finish = await submit(right);
    expect(await finish.json()).toMatchObject({
      token: expect.stringMatching(/^[0-9a-f]{32}$/),
      failedCodes: 1,
    });
  });

  it("sai sozinha ou é desconectada pelo site", async () => {
    const session = await connected();
    const { email, web, ip, token } = session;
    const connection = (method = "GET") =>
      send("/v2/auth/extension", {
        method,
        cookie: web.cookie(),
        ip,
        origin: null,
      });
    expect(await (await connection()).json()).toMatchObject({
      connected: true,
      lastUsedAt: expect.any(String),
    });
    const logout = await send("/extension/logout", {
      method: "POST",
      token,
      ip,
    });
    expect(logout.status).toBe(204);
    expect(await vaultStatus(session)).toBe(401);
    expect(await (await connection()).json()).toEqual({
      available: true,
      connected: false,
    });
    extensionConfig.origins = [];
    expect(await (await connection()).json()).toEqual({
      available: false,
      connected: false,
    });
    extensionConfig.origins = [ORIGIN];

    const again = await (await extensionLogin(email, ip)).json();
    const second = { ...session, token: again.token as string };
    expect(await vaultStatus(second)).toBe(200);
    expect((await connection("DELETE")).status).toBe(204);
    expect(await vaultStatus(second)).toBe(401);
    expect(await webStatus(session)).toBe(200);
  });

  it("um novo login no site não derruba a extensão, e vice-versa", async () => {
    const session = await connected();
    const elsewhere = client();
    await login(elsewhere, session.email, PASSWORD);
    expect(await webStatus(session)).toBe(401);
    expect(await vaultStatus(session)).toBe(200);
    await extensionLogin(session.email, session.ip);
    expect(await vaultStatus(session)).toBe(401);
    expect(
      await webStatus({ ...session, web: elsewhere, ip: elsewhere.ip }),
    ).toBe(200);
  });
});
