import { beforeEach, describe, expect, it } from "bun:test";
import { faker } from "@faker-js/faker";
import { createId } from "@paralleldrive/cuid2";
import { app } from "@/index";
import { dbTransaction } from "@tests/helpers/database/db-transaction";
import { UserFactory } from "@tests/factories/user/user.factory";
import { VaultFactory } from "@tests/factories/vault/vault.factory";
import { authHelper } from "@tests/helpers/modules/auth.helper";
import { VAULT_ERRORS } from "@modules/vault/vault.constants";

const vaultPayload = () => ({
  encryptedHeader: Buffer.from(faker.string.alphanumeric(32)).toString(
    "base64",
  ),
  encryptedBody: Buffer.from(faker.string.alphanumeric(64)).toString("base64"),
  clientIv: Buffer.alloc(12).toString("base64"),
});

const makeRequest = (
  method: string,
  path: string,
  opts: { sessionCookie?: string; body?: unknown; ip?: string; userAgent?: string } = {},
) =>
  app.handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": opts.ip ?? "203.0.113.10",
        "user-agent": opts.userAgent ?? "lock-room-tests/1.0",
        ...(opts.sessionCookie && { Cookie: opts.sessionCookie }),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    }),
  );

const get = (path: string, sessionCookie?: string) =>
  makeRequest("GET", path, { sessionCookie });

const post = (path: string, sessionCookie?: string, body?: unknown) =>
  makeRequest("POST", path, { sessionCookie, body });

const del = (path: string, sessionCookie?: string) =>
  makeRequest("DELETE", path, { sessionCookie });

describe("PATCH /vault/:id/header", () => {
  dbTransaction();

  const replacement = () => ({
    encryptedHeader: vaultPayload().encryptedHeader,
    clientHeaderIv: Buffer.alloc(12, 2).toString("base64"),
  });

  it("atualiza o cabeçalho de um item antigo sem modificar o conteúdo", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);
    const original = vaultPayload();
    const { cuid } = await (await post("/vault", sessionCookie, original)).json();
    const body = replacement();
    const res = await makeRequest("PATCH", `/vault/${cuid}/header`, { sessionCookie, body });
    expect(res.status).toBe(204);
    const detail = await (await get(`/vault/${cuid}`, sessionCookie)).json();
    expect(detail).toMatchObject({ ...original, ...body });
    const items = await (await get("/vault", sessionCookie)).json();
    expect(items[0]).toMatchObject(body);
    expect(items[0]).not.toHaveProperty("encryptedBody");
  });

  it("só troca o cabeçalho esperado, para não desfazer outra edição", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);
    const original = vaultPayload();
    const { cuid } = await (await post("/vault", sessionCookie, original)).json();
    const patch = (body: unknown) =>
      makeRequest("PATCH", `/vault/${cuid}/header`, { sessionCookie, body });
    // A legacy entry has no header IV of its own.
    const first = replacement();
    expect((await patch({ ...first, expectedHeaderIv: original.clientIv })).status).toBe(204);
    const stale = { ...replacement(), clientHeaderIv: Buffer.alloc(12, 3).toString("base64") };
    expect((await patch({ ...stale, expectedHeaderIv: original.clientIv })).status).toBe(409);
    expect(await (await get(`/vault/${cuid}`, sessionCookie)).json()).toMatchObject(first);
    expect((await patch({ ...stale, expectedHeaderIv: first.clientHeaderIv })).status).toBe(204);
    expect((await patch({ ...stale, expectedHeaderIv: "bad" })).status).toBe(422);
  });

  it("protege o cabeçalho e recusa um IV inválido", async () => {
    const [owner, other] = await new UserFactory().setCount(2).create();
    const sessionCookie = await authHelper.getSessionCookie(owner!);
    const otherCookie = await authHelper.getSessionCookie(other!);
    const original = { ...vaultPayload(), ...replacement() };
    const { cuid } = await (await post("/vault", sessionCookie, original)).json();
    const path = `/vault/${cuid}/header`;
    const body = replacement();
    expect((await makeRequest("PATCH", path, { body })).status).toBe(401);
    expect((await makeRequest("PATCH", path, { sessionCookie: otherCookie, body })).status).toBe(404);
    expect((await makeRequest("PATCH", path, { sessionCookie, body: { ...body, clientHeaderIv: "bad" } })).status).toBe(422);
    expect(await (await get(`/vault/${cuid}`, sessionCookie)).json()).toMatchObject(original);
  });
});

describe("PATCH /vault/:id", () => {
  dbTransaction();

  const replacement = () => ({
    encryptedHeader: vaultPayload().encryptedHeader,
    clientHeaderIv: Buffer.alloc(12, 2).toString("base64"),
    encryptedBody: vaultPayload().encryptedBody,
    clientIv: Buffer.alloc(12, 3).toString("base64"),
  });

  it("substitui cabeçalho e conteúdo de um item antigo", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);
    const { cuid } = await (
      await post("/vault", sessionCookie, vaultPayload())
    ).json();
    const body = replacement();
    const res = await makeRequest("PATCH", `/vault/${cuid}`, {
      sessionCookie,
      body,
    });
    expect(res.status).toBe(204);
    const detail = await (await get(`/vault/${cuid}`, sessionCookie)).json();
    expect(detail).toMatchObject(body);
    const items = await (await get("/vault", sessionCookie)).json();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      encryptedHeader: body.encryptedHeader,
      clientHeaderIv: body.clientHeaderIv,
      clientIv: body.clientIv,
    });
  });

  it("exige sessão e não altera itens de outro usuário", async () => {
    const [owner, other] = await new UserFactory().setCount(2).create();
    const sessionCookie = await authHelper.getSessionCookie(owner!);
    const otherCookie = await authHelper.getSessionCookie(other!);
    const original = { ...vaultPayload(), ...replacement() };
    const { cuid } = await (
      await post("/vault", sessionCookie, original)
    ).json();
    const path = `/vault/${cuid}`;
    const body = replacement();
    expect((await makeRequest("PATCH", path, { body })).status).toBe(401);
    expect(
      (await makeRequest("PATCH", path, { sessionCookie: otherCookie, body }))
        .status,
    ).toBe(404);
    expect(
      (
        await makeRequest("PATCH", `/vault/${createId()}`, {
          sessionCookie,
          body,
        })
      ).status,
    ).toBe(404);
    expect(
      await (await get(path, sessionCookie)).json(),
    ).toMatchObject(original);
  });

  it("recusa campos ausentes, IV inválido e IVs iguais", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);
    const { cuid } = await (
      await post("/vault", sessionCookie, vaultPayload())
    ).json();
    const path = `/vault/${cuid}`;
    const body = replacement();
    const { encryptedBody: _omitted, ...withoutBody } = body;
    for (const invalid of [
      withoutBody,
      { ...body, clientIv: "bad" },
      { ...body, clientIv: body.clientHeaderIv },
      { ...body, extra: "field" },
    ]) {
      expect(
        (await makeRequest("PATCH", path, { sessionCookie, body: invalid }))
          .status,
      ).toBe(422);
    }
  });
});

describe("POST /vault", () => {
  dbTransaction();

  it("recusa o mesmo IV no corpo e no cabeçalho novo", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);
    const payload = vaultPayload();
    const res = await post("/vault", sessionCookie, {
      ...payload,
      clientHeaderIv: payload.clientIv,
    });
    expect(res.status).toBe(422);
  });

  it("deve armazenar um item e retornar 201 com cuid", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);

    const res = await post("/vault", sessionCookie, vaultPayload());
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data).toHaveProperty("cuid");
    expect(typeof data.cuid).toBe("string");
  });

  it("deve retornar 401 sem sessão", async () => {
    const res = await post("/vault", undefined, vaultPayload());

    expect(res.status).toBe(401);
  });

  it("deve retornar 401 com sessão inválida", async () => {
    const res = await post("/vault", "lock_room_session=invalid", vaultPayload());

    expect(res.status).toBe(401);
  });

  it("deve invalidar sessão ao mudar subnet", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!, {
      ip: "203.0.113.10",
    });

    const changedSubnet = await makeRequest("POST", "/vault", {
      sessionCookie,
      body: vaultPayload(),
      ip: "198.51.100.10",
    });

    expect(changedSubnet.status).toBe(401);

    const reusedCookie = await post("/vault", sessionCookie, vaultPayload());
    expect(reusedCookie.status).toBe(401);
  });

  it("deve invalidar sessão ao mudar user-agent", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!, {
      userAgent: "agent-a/1.0",
    });

    const changedUserAgent = await makeRequest("POST", "/vault", {
      sessionCookie,
      body: vaultPayload(),
      userAgent: "agent-b/1.0",
    });
    expect(changedUserAgent.status).toBe(401);
  });

  it("deve retornar 422 com body inválido", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);

    const res = await post("/vault", sessionCookie, {
      encryptedHeader: "only-one-field",
    });
    const data = await res.json();

    expect(res.status).toBe(422);
    expect(data).toHaveProperty("errors");
  });
});

describe("GET /vault", () => {
  dbTransaction();

  it("deve retornar lista vazia quando não há itens", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);

    const res = await get("/vault", sessionCookie);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data).toEqual([]);
  });

  it("deve retornar apenas os itens do usuário autenticado", async () => {
    const [user] = await new UserFactory().create();
    const sessionCookie = await authHelper.getSessionCookie(user!);

    await new VaultFactory().setCount(2).create(user!.cuid);

    const [otherUser] = await new UserFactory().create();
    await new VaultFactory().create(otherUser!.cuid);

    const res = await get("/vault", sessionCookie);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data).toHaveLength(2);
    expect(data[0]).toHaveProperty("cuid");
    expect(data[0]).toHaveProperty("encryptedHeader");
    expect(data[0]).toHaveProperty("clientIv");
    expect(data[0]).toHaveProperty("createdAt");
  });

  it("deve retornar 401 sem sessão", async () => {
    const res = await get("/vault");

    expect(res.status).toBe(401);
  });
});

describe("GET /vault/:id", () => {
  dbTransaction();

  let sessionCookie: string;
  let cuid: string;

  beforeEach(async () => {
    const [user] = await new UserFactory().create();
    sessionCookie = await authHelper.getSessionCookie(user!);
    const [item] = await new VaultFactory().create(user!.cuid);
    cuid = item!.cuid;
  });

  it("deve retornar o item com dados descriptografados", async () => {
    const res = await get(`/vault/${cuid}`, sessionCookie);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data).toHaveProperty("cuid", cuid);
    expect(data).toHaveProperty("encryptedHeader");
    expect(data).toHaveProperty("encryptedBody");
    expect(data).toHaveProperty("clientIv");
    expect(data).toHaveProperty("createdAt");
  });

  it("deve retornar 401 sem sessão", async () => {
    const res = await get(`/vault/${cuid}`);

    expect(res.status).toBe(401);
  });

  it("deve retornar 403 ao acessar item de outro usuário", async () => {
    const [otherUser] = await new UserFactory().create();
    const otherSessionCookie = await authHelper.getSessionCookie(otherUser!);

    const res = await get(`/vault/${cuid}`, otherSessionCookie);
    const data = await res.json();

    expect(res.status).toBe(403);
    expect(data.message).toBe(VAULT_ERRORS.FORBIDDEN);
  });

  it("deve retornar 404 para item inexistente", async () => {
    const res = await get(`/vault/${createId()}`, sessionCookie);
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.message).toBe(VAULT_ERRORS.NOT_FOUND);
  });

  it("deve retornar 422 para id com formato inválido", async () => {
    const res = await get("/vault/not-a-valid-id", sessionCookie);

    expect(res.status).toBe(422);
  });
});

describe("DELETE /vault/:id", () => {
  dbTransaction();

  let sessionCookie: string;
  let cuid: string;

  beforeEach(async () => {
    const [user] = await new UserFactory().create();
    sessionCookie = await authHelper.getSessionCookie(user!);
    const [item] = await new VaultFactory().create(user!.cuid);
    cuid = item!.cuid;
  });

  it("deve deletar o item e retornar 204", async () => {
    const res = await del(`/vault/${cuid}`, sessionCookie);

    expect(res.status).toBe(204);
  });

  it("deve retornar 401 sem sessão", async () => {
    const res = await del(`/vault/${cuid}`);

    expect(res.status).toBe(401);
  });

  it("deve retornar 404 ao deletar item de outro usuário", async () => {
    const [otherUser] = await new UserFactory().create();
    const otherSessionCookie = await authHelper.getSessionCookie(otherUser!);

    const res = await del(`/vault/${cuid}`, otherSessionCookie);
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.message).toBe(VAULT_ERRORS.NOT_FOUND);
  });

  it("deve retornar 404 para item inexistente", async () => {
    const res = await del(`/vault/${createId()}`, sessionCookie);
    const data = await res.json();

    console.log(data);

    expect(res.status).toBe(404);
    expect(data.message).toBe(VAULT_ERRORS.NOT_FOUND);
  });
});
