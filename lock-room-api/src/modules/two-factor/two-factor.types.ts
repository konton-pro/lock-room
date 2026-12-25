import type { twoFactor } from "@schema/two-factor.schema";

export type TwoFactor = typeof twoFactor.$inferSelect;

export type EncryptedSecret = Pick<
  TwoFactor,
  "secret" | "secretIv" | "secretTag"
>;

export type AcceptedCode = Partial<
  Pick<TwoFactor, "lastUsedStep" | "backupCodeHashes">
>;

export type VerifyResult =
  | { status: "accepted"; failedCodes: number }
  | { status: "locked"; lockedUntil: Date }
  | { status: "invalid" }
  | { status: "disabled" };
