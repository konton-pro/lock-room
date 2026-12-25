import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@database/index";
import { twoFactor } from "@schema/two-factor.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { users } from "@schema/users.schema";
import {
  LOCK_STEPS_MS,
  MAX_FAILED_ATTEMPTS,
} from "@modules/two-factor/two-factor.constants";
import type {
  AcceptedCode,
  EncryptedSecret,
  TwoFactor,
  VerifyResult,
} from "@modules/two-factor/two-factor.types";

const lockEnd = (now: Date, previousLocks: number) => {
  const step = Math.min(previousLocks, LOCK_STEPS_MS.length - 1);
  return new Date(now.getTime() + LOCK_STEPS_MS[step]!);
};

const enabled = (userId: number) =>
  and(eq(twoFactor.userId, userId), isNotNull(twoFactor.enabledAt));

export const twoFactorRepository = {
  find: async (userId: number) => {
    const [row] = await db
      .select()
      .from(twoFactor)
      .where(eq(twoFactor.userId, userId));
    return row ?? null;
  },

  /** Stores a pending secret. Returns false if two-factor is already on. */
  savePending: async (userId: number, secret: EncryptedSecret) => {
    const [saved] = await db
      .insert(twoFactor)
      .values({ userId, ...secret })
      .onConflictDoUpdate({
        target: twoFactor.userId,
        set: { ...secret, updatedAt: new Date() },
        setWhere: isNull(twoFactor.enabledAt),
      })
      .returning({ userId: twoFactor.userId });
    return !!saved;
  },

  /**
   * Matches on the secret, so a setup restarted elsewhere is not enabled. Also
   * ends the extension's session, which was opened without a code.
   */
  enable: (
    pending: TwoFactor,
    lastUsedStep: number,
    backupCodeHashes: string[],
  ) =>
    db.transaction(async (tx) => {
      // The same lock as createSession, so no sign-in slips in between.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, pending.userId))
        .for("update");
      const now = new Date();
      const [row] = await tx
        .update(twoFactor)
        .set({ enabledAt: now, lastUsedStep, backupCodeHashes, updatedAt: now })
        .where(
          and(
            eq(twoFactor.userId, pending.userId),
            eq(twoFactor.secret, pending.secret),
            isNull(twoFactor.enabledAt),
          ),
        )
        .returning({ userId: twoFactor.userId });
      if (!row) return false;
      await tx
        .delete(userSessions)
        .where(
          and(
            eq(userSessions.userId, pending.userId),
            eq(userSessions.client, "extension"),
          ),
        );
      return true;
    }),

  // The row lock serializes guesses, and the result is returned rather than
  // thrown so a failed attempt is committed.
  verify: (
    userId: number,
    accept: (row: TwoFactor) => AcceptedCode | null,
  ): Promise<VerifyResult> =>
    db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(twoFactor)
        .where(enabled(userId))
        .for("update");
      if (!row) return { status: "disabled" };
      const now = new Date();
      if (row.lockedUntil && row.lockedUntil > now)
        return { status: "locked", lockedUntil: row.lockedUntil };
      const accepted = accept(row);
      const failures = accepted ? 0 : row.failedAttempts + 1;
      const locks = accepted ? 0 : row.lockCount;
      const locked = failures >= MAX_FAILED_ATTEMPTS;
      await tx
        .update(twoFactor)
        .set({
          ...accepted,
          failedAttempts: locked ? 0 : failures,
          lockCount: locked ? locks + 1 : locks,
          lockedUntil: locked ? lockEnd(now, locks) : null,
          updatedAt: now,
        })
        .where(eq(twoFactor.userId, userId));
      if (!accepted) return { status: "invalid" };
      return {
        status: "accepted",
        failedCodes: row.lockCount * MAX_FAILED_ATTEMPTS + row.failedAttempts,
      };
    }),

  replaceBackupCodes: async (userId: number, backupCodeHashes: string[]) => {
    await db
      .update(twoFactor)
      .set({ backupCodeHashes, updatedAt: new Date() })
      .where(enabled(userId));
  },

  remove: async (userId: number) => {
    await db.delete(twoFactor).where(eq(twoFactor.userId, userId));
  },
};
