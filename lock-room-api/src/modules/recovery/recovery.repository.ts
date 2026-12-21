import { eq, and } from "drizzle-orm";
import { db } from "@database/index";
import { recoveryKeys } from "@schema/recovery-keys.schema";
import { ConflictException } from "@exceptions/conflict.exception";
import { userSessions } from "@schema/user-sessions.schema";
import type { MasterKeyData } from "@modules/auth/auth.types";
import { users } from "@schema/users.schema";
import type {
  CreateRecoveryData,
  UpdateRecoveryPayload,
} from "@modules/recovery/recovery.types";

export const recoveryRepository = {
  findUserIdByCuid: async (cuid: string) => {
    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.cuid, cuid),
      columns: { id: true },
    });
    return user?.id ?? null;
  },

  findByUserCuid: async (userCuid: string) => {
    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.cuid, userCuid),
      columns: { id: true },
    });
    if (!user) return null;

    return (
      (await db.query.recoveryKeys.findFirst({
        where: (r, { eq }) => eq(r.userId, user.id),
      })) ?? null
    );
  },

  findByEmailAndHash: async (email: string, hash: string) => {
    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.email, email),
      columns: { id: true, cuid: true, vaultVersion: true, authVersion: true },
    });
    if (!user) return null;

    const recovery = await db.query.recoveryKeys.findFirst({
      where: (r, { eq: e }) =>
        and(e(r.userId, user.id), e(r.recoveryKeyHash, hash)),
    });
    if (!recovery) return null;

    return {
      ...recovery,
      userCuid: user.cuid,
      vaultVersion: user.vaultVersion,
      authVersion: user.authVersion,
    };
  },

  upsert: async (data: CreateRecoveryData, version: string | null = null) =>
    db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, data.userId))
        .for("update");
      if (!user || user.vaultVersion !== version)
        throw new ConflictException("Vault changed");
      const [saved] = await tx
        .insert(recoveryKeys)
        .values(data)
        .onConflictDoUpdate({
          target: recoveryKeys.userId,
          set: { ...data, updatedAt: new Date() },
        })
        .returning();
      return saved;
    }),

  reset: (
    userId: number,
    version: string | null,
    hash: string,
    password: string,
    keys: MasterKeyData,
    payload: UpdateRecoveryPayload,
  ) =>
    db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!user || user.vaultVersion !== version)
        throw new ConflictException("Vault changed");
      const [updated] = await tx
        .update(recoveryKeys)
        .set({ ...payload, updatedAt: new Date() })
        .where(
          and(
            eq(recoveryKeys.userId, userId),
            eq(recoveryKeys.recoveryKeyHash, hash),
          ),
        )
        .returning({ id: recoveryKeys.id });
      if (!updated) throw new ConflictException("Recovery key changed");
      await tx
        .update(users)
        .set({
          ...keys,
          password,
          updatedAt: new Date(),
          pendingPasswordChange: null,
        })
        .where(eq(users.id, userId));
      await tx.delete(userSessions).where(eq(userSessions.userId, userId));
    }),
};
