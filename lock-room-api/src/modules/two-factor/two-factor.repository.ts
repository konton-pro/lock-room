import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@database/index";
import { twoFactor } from "@schema/two-factor.schema";
import {
  LOCK_MS,
  MAX_FAILED_ATTEMPTS,
} from "@modules/two-factor/two-factor.constants";
import type {
  AcceptedCode,
  EncryptedSecret,
  TwoFactor,
  VerifyResult,
} from "@modules/two-factor/two-factor.types";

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

  /** Matches on the secret, so a setup restarted elsewhere is not enabled. */
  enable: async (
    pending: TwoFactor,
    lastUsedStep: number,
    backupCodeHashes: string[],
  ) => {
    const now = new Date();
    const [row] = await db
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
    return !!row;
  },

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
      if (!row) return "disabled";
      const now = new Date();
      if (row.lockedUntil && row.lockedUntil > now) return "locked";
      const accepted = accept(row);
      const failures = accepted ? 0 : row.failedAttempts + 1;
      const locked = failures >= MAX_FAILED_ATTEMPTS;
      await tx
        .update(twoFactor)
        .set({
          ...accepted,
          failedAttempts: locked ? 0 : failures,
          lockedUntil: locked ? new Date(now.getTime() + LOCK_MS) : null,
          updatedAt: now,
        })
        .where(eq(twoFactor.userId, userId));
      return accepted ? "accepted" : "invalid";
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
