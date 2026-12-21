import { describe, expect, it } from "bun:test";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { app } from "@/index";
import { db } from "@database/index";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { recoveryKeys } from "@schema/recovery-keys.schema";
import { vault } from "@schema/vault.schema";
import { dbTransaction } from "@tests/helpers/database/db-transaction";
import { UserFactory } from "@tests/factories/user/user.factory";
import { VaultFactory } from "@tests/factories/vault/vault.factory";
import { authHelper } from "@tests/helpers/modules/auth.helper";

const encoded = (n: number) => randomBytes(n).toString("base64");
const path = "/auth/change-password";
async function fixture(count = 2) {
  const [account] = await new UserFactory().create();
  const cookie = await authHelper.getSessionCookie(account!);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.cuid, account!.cuid));
  const id = user!.id;
  if (count) await new VaultFactory().setCount(count).create(account!.cuid);
  const keyHash = randomBytes(32).toString("hex");
  await db.insert(recoveryKeys).values({
    userId: id,
    recoveryKeyHash: keyHash,
    encryptedPayload: randomBytes(64),
    clientIv: randomBytes(12),
    clientTag: randomBytes(16),
    serverIv: randomBytes(12),
    serverTag: randomBytes(16),
  });
  await db.insert(userSessions).values({
    userId: id,
    sessionIdHash: randomBytes(32).toString("hex"),
    ipSubnet: "other",
    userAgentHash: "other",
    expiresAt: new Date(Date.now() + 60000),
  });

  const post = (url: string, body: unknown, version?: string) =>
    app.handle(
      new Request("http://localhost" + url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie,
          "x-forwarded-for": "203.0.113.10",
          "user-agent": "lock-room-tests/1.0",
          ...(version && { "x-vault-version": version }),
        },
        body: JSON.stringify(body),
      }),
    );
  const currentPassword = account!.password;
  const prepared = await post(path + "/prepare", { currentPassword });
  expect(prepared.status).toBe(200);
  const { changeId, entries } = await prepared.json();
  const payload = {
    currentPassword,
    changeId,
    newPassword: "new-password-123",
    encryptedMasterKey: encoded(64),
    masterKeySalt: encoded(16),
    masterKeyIv: encoded(12),
    masterKeyTag: encoded(16),
    recoveryEncryptedPayload: encoded(64),
    recoveryIv: encoded(12),
    recoveryTag: encoded(16),
    recoveryKeyHash: randomBytes(32).toString("hex"),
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
  return {
    post,
    state,
    payload,
    keyHash,
    email: account!.email,
    resolve: () => post(path + "/status", { changeId, previousVersion: null }),
  };
}

describe("POST /auth/change-password", () => {
  dbTransaction();
  it("recusa a senha errada antes de fornecer o cofre e exige uma chave de recuperação nova", async () => {
    const { post, state, payload, keyHash } = await fixture(0);
    const before = await state();
    expect(
      (await post(path + "/prepare", { currentPassword: "wrong" })).status,
    ).toBe(403);
    expect(
      (await post(path, { ...payload, recoveryKeyHash: keyHash })).status,
    ).toBe(409);
    expect(await state()).toEqual(before);
    expect((await post(path, payload)).status).toBe(204);
  });
  it("reverte a primeira gravação, credenciais, recuperação e sessões se a segunda entrada divergir", async () => {
    const { post, state, payload } = await fixture();
    const before = await state();
    payload.entries[1]!.version = encoded(32);
    expect((await post(path, payload)).status).toBe(409);
    expect(await state()).toEqual(before);
  });
  it("recusa senha incorreta, entradas ausentes ou duplicadas e IVs iguais", async () => {
    const { post, state, payload } = await fixture();
    const before = await state();
    expect(
      (await post(path, { ...payload, currentPassword: "wrong" })).status,
    ).toBe(403);
    expect((await post(path, { ...payload, entries: [] })).status).toBe(409);
    expect(
      (
        await post(path, {
          ...payload,
          entries: [payload.entries[0], payload.entries[0]],
        })
      ).status,
    ).toBe(409);
    const data = payload.entries[0]!.data;
    data.clientIv = data.clientHeaderIv;
    expect((await post(path, payload)).status).toBe(422);
    expect(await state()).toEqual(before);
  });
  it("cancela envios atrasados após confirmar que nada mudou", async () => {
    const { post, payload, resolve } = await fixture(0);
    expect(await (await resolve()).json()).toEqual({ status: "unchanged" });
    expect((await post(path, payload)).status).toBe(409);
  });
  it("confirma a troca, preserva a sessão atual, bloqueia escritas antigas e aceita a nova senha", async () => {
    const { post, payload, resolve, state, email, keyHash } = await fixture();
    expect((await post(path, payload)).status).toBe(204);
    expect(await (await resolve()).json()).toEqual({ status: "committed" });
    expect((await state()).sessions).toHaveLength(1);
    const prepared = await post(path + "/prepare", {
      currentPassword: payload.newPassword,
    });
    const result = await prepared.json();
    for (const entry of payload.entries)
      expect(result.entries).toContainEqual(
        expect.objectContaining({ cuid: entry.cuid, ...entry.data }),
      );
    const data = payload.entries[0]!.data;
    expect((await post("/vault", data)).status).toBe(409);
    expect((await post("/vault", data, payload.changeId)).status).toBe(201);
    expect(
      (await post("/recovery/verify", { email, recoveryKeyHash: keyHash }))
        .status,
    ).toBe(404);
    const recovery = await post("/recovery/verify", {
      email,
      recoveryKeyHash: payload.recoveryKeyHash,
    });
    expect(await recovery.json()).toMatchObject({
      encryptedPayload: payload.recoveryEncryptedPayload,
      vaultVersion: payload.changeId,
    });
    expect(
      (await post("/auth/login", { email, password: payload.currentPassword }))
        .status,
    ).toBe(401);
    const login = await post("/auth/login", {
      email,
      password: payload.newPassword,
    });
    expect(await login.json()).toMatchObject({
      encryptedMasterKey: payload.encryptedMasterKey,
      vaultVersion: payload.changeId,
    });
  });
});
