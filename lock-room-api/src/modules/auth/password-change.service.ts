import { and, eq, ne } from "drizzle-orm";
import { db } from "@database/index";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { vault } from "@schema/vault.schema";
import { recoveryKeys } from "@schema/recovery-keys.schema";
import { ConflictException } from "@exceptions/conflict.exception";
import { ForbiddenException } from "@exceptions/forbidden.exception";
import { authRepository, credentialOf, lockAccount } from "./auth.repository";
import type {
  ChangePassword,
  PasswordChangeInput,
} from "./password-change.schema";
import type { ServerCrypto } from "@modules/vault/vault.types";
import {
  decryptVaultItem,
  encryptVaultItem,
} from "@modules/vault/vault.service";

const conflict = () => new ConflictException("The vault has changed");
type User = typeof users.$inferSelect;

export type CredentialChange = {
  verified: string;
  fields: Partial<typeof users.$inferInsert>;
  reusesKey: (user: User) => boolean;
};

async function verifyPassword(cuid: string, password: string) {
  const user = await authRepository.findByCuid(cuid);
  if (
    !user?.password ||
    user.authVersion !== 1 ||
    !(await Bun.password.verify(password, user.password))
  )
    throw new ForbiddenException("Incorrect current password");
  return user.password;
}

// The server generates new authentication tags on every header or body edit.
function version(
  row: Pick<typeof vault.$inferSelect, "serverHeaderTag" | "serverBodyTag">,
) {
  return Buffer.concat([row.serverHeaderTag, row.serverBodyTag]).toString(
    "base64",
  );
}

export const passwordChangeService = {
  async prepare(
    cuid: string,
    session: string,
    currentPassword: string,
    crypto: ServerCrypto,
  ) {
    const verified = await verifyPassword(cuid, currentPassword);
    return passwordChangeService.prepareVerified(
      cuid,
      session,
      verified,
      crypto,
    );
  },

  async prepareVerified(
    cuid: string,
    session: string,
    verified: string,
    crypto: ServerCrypto,
  ) {
    return db.transaction(async (tx) => {
      const user = await lockAccount(tx, cuid, session);
      if (credentialOf(user) !== verified) throw conflict();
      const rows = await tx
        .select()
        .from(vault)
        .where(eq(vault.userId, user.id));
      const changeId = globalThis.crypto.randomUUID();
      await tx
        .update(users)
        .set({ pendingPasswordChange: changeId })
        .where(eq(users.id, user.id));
      return {
        changeId,
        previousVersion: user.vaultVersion,
        encryptedMasterKey: user.encryptedMasterKey,
        masterKeySalt: user.masterKeySalt,
        masterKeyIv: user.masterKeyIv,
        masterKeyTag: user.masterKeyTag,
        wrappedVaultKey: user.wrappedVaultKey,
        wrappedVaultKeyIv: user.wrappedVaultKeyIv,
        entries: rows.map((row) => ({
          ...decryptVaultItem(row, crypto),
          version: version(row),
        })),
      };
    });
  },

  async commit(
    cuid: string,
    session: string,
    input: ChangePassword,
    crypto: ServerCrypto,
  ) {
    const verified = await verifyPassword(cuid, input.currentPassword);
    const password = await Bun.password.hash(input.newPassword);
    await passwordChangeService.commitVerified(
      cuid,
      session,
      input,
      {
        verified,
        fields: {
          password,
          encryptedMasterKey: input.encryptedMasterKey,
          masterKeySalt: input.masterKeySalt,
          masterKeyIv: input.masterKeyIv,
          masterKeyTag: input.masterKeyTag,
        },
        reusesKey: (user) => user.masterKeySalt === input.masterKeySalt,
      },
      crypto,
    );
  },

  async commitVerified(
    cuid: string,
    session: string,
    input: PasswordChangeInput,
    credential: CredentialChange,
    crypto: ServerCrypto,
  ) {
    await db.transaction(async (tx) => {
      const user = await lockAccount(tx, cuid, session);
      if (
        credentialOf(user) !== credential.verified ||
        user.pendingPasswordChange !== input.changeId ||
        credential.reusesKey(user)
      )
        throw conflict();
      const rows = await tx
        .select({
          cuid: vault.cuid,
          serverHeaderTag: vault.serverHeaderTag,
          serverBodyTag: vault.serverBodyTag,
        })
        .from(vault)
        .where(eq(vault.userId, user.id))
        .for("update");
      const versions = new Map(rows.map((row) => [row.cuid, version(row)]));
      if (versions.size !== input.entries.length) throw conflict();

      const [existing] = await tx
        .select({ hash: recoveryKeys.recoveryKeyHash })
        .from(recoveryKeys)
        .where(eq(recoveryKeys.userId, user.id));
      if (existing?.hash === input.recoveryKeyHash)
        throw new ConflictException("A new recovery key is required");

      const updatedAt = new Date();
      await tx
        .update(users)
        .set({
          ...credential.fields,
          updatedAt,
          pendingPasswordChange: null,
          vaultVersion: input.changeId,
        })
        .where(eq(users.id, user.id));

      const recovery = crypto.encrypt(
        Buffer.from(input.recoveryEncryptedPayload, "base64"),
      );
      const fields = {
        recoveryKeyHash: input.recoveryKeyHash,
        encryptedPayload: recovery.encrypted,
        serverIv: recovery.iv,
        serverTag: recovery.tag,
        updatedAt,
        clientIv: Buffer.from(input.recoveryIv, "base64"),
        clientTag: Buffer.from(input.recoveryTag, "base64"),
      };
      await tx
        .insert(recoveryKeys)
        .values({ userId: user.id, ...fields })
        .onConflictDoUpdate({ target: recoveryKeys.userId, set: fields });
      await tx
        .delete(userSessions)
        .where(
          and(
            eq(userSessions.userId, user.id),
            ne(userSessions.sessionIdHash, session),
          ),
        );

      for (const entry of input.entries) {
        if (versions.get(entry.cuid) !== entry.version) throw conflict();
        versions.delete(entry.cuid);
        await tx
          .update(vault)
          .set({ ...encryptVaultItem(entry.data, crypto), updatedAt })
          .where(and(eq(vault.userId, user.id), eq(vault.cuid, entry.cuid)));
      }
    });
  },

  async resolve(
    cuid: string,
    session: string,
    changeId: string,
    previousVersion: string | null,
  ) {
    return db.transaction(async (tx) => {
      const user = await lockAccount(tx, cuid, session);
      if (user.vaultVersion === changeId) return { status: "committed" };
      if (user.vaultVersion !== previousVersion) throw conflict();
      // Cancel an uncommitted request so a delayed POST cannot commit after this response.
      if (user.pendingPasswordChange === changeId)
        await tx
          .update(users)
          .set({ pendingPasswordChange: null })
          .where(eq(users.id, user.id));
      return { status: "unchanged" };
    });
  },
};
