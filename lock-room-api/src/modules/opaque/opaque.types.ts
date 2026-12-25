import type { opaqueFlows } from "@schema/opaque-flows.schema";

export type OpaqueFlowPurpose =
  | "login"
  | "register"
  | "upgrade"
  | "recovery"
  | "reauth"
  | "two-factor";

export type OpaqueFlow = typeof opaqueFlows.$inferSelect;

export type NewOpaqueFlow = Omit<
  typeof opaqueFlows.$inferInsert,
  "id" | "expiresAt" | "createdAt" | "purpose"
> & { purpose: OpaqueFlowPurpose };

export type WrappedVaultKey = {
  registrationRecord: string;
  wrappedVaultKey: string;
  wrappedVaultKeyIv: string;
};

export type RecoveryPayload = {
  recoveryEncryptedPayload: string;
  recoveryIv: string;
  recoveryTag: string;
};
