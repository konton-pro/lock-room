import type { twoFactor } from "@schema/two-factor.schema";

export type TwoFactor = typeof twoFactor.$inferSelect;

export type EncryptedSecret = Pick<
  TwoFactor,
  "secret" | "secretIv" | "secretTag"
>;

export type AcceptedCode = Partial<
  Pick<TwoFactor, "lastUsedStep" | "backupCodeHashes">
>;

export type VerifyResult = "accepted" | "invalid" | "locked" | "disabled";
