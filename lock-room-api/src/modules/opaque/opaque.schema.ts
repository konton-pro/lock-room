import { z } from "zod";
import { updateVaultSchema } from "@modules/vault/vault.schema";

const message = z
  .string()
  .max(2048)
  .regex(/^[A-Za-z0-9_-]+$/);
const encoded = (bytes: number) =>
  z
    .string()
    .base64()
    .refine((value) => Buffer.byteLength(value, "base64") === bytes);
const keyHash = z.string().regex(/^[a-f0-9]{64}$/);

const wrappedVaultKey = {
  registrationRecord: message,
  wrappedVaultKey: encoded(80),
  wrappedVaultKeyIv: encoded(12),
};

const recoveryPayload = {
  recoveryEncryptedPayload: encoded(64),
  recoveryIv: encoded(12),
  recoveryTag: encoded(16),
};

export const registerStartSchema = z.strictObject({
  email: z.email().max(255),
  registrationRequest: message,
});

export const registerFinishSchema = z.strictObject({
  flowId: z.uuid(),
  name: z.string().min(1).max(255),
  ...wrappedVaultKey,
  ...recoveryPayload,
  recoveryKeyHash: keyHash,
});

export const loginStartSchema = z.strictObject({
  email: z.email().max(255),
  startLoginRequest: message,
});

export const loginFinishSchema = z.strictObject({
  flowId: z.uuid(),
  finishLoginRequest: message,
});

export const upgradeStartSchema = z.strictObject({
  registrationRequest: message,
});

export const upgradeVerifySchema = z.strictObject({
  flowId: z.uuid(),
  ...wrappedVaultKey,
  startLoginRequest: message,
});

export const reauthStartSchema = z.strictObject({
  startLoginRequest: message,
});

export const reauthFinishSchema = z.strictObject({
  flowId: z.uuid(),
  finishLoginRequest: message,
  // Only a password change needs a new registration.
  registrationRequest: message.optional(),
});

export const recoveryStartSchema = z.strictObject({
  email: z.email().max(255),
  recoveryKeyHash: keyHash,
  registrationRequest: message,
});

export const recoveryFinishSchema = z.strictObject({
  flowId: z.uuid(),
  vaultVersion: z.uuid().nullable(),
  ...wrappedVaultKey,
  ...recoveryPayload,
});

export const changePasswordPrepareSchema = z.strictObject({
  reauthId: z.uuid(),
});

export const changePasswordSchema = z.strictObject({
  changeId: z.uuid(),
  reauthId: z.uuid(),
  ...wrappedVaultKey,
  ...recoveryPayload,
  recoveryKeyHash: keyHash,
  entries: z.array(
    z.strictObject({
      cuid: z.cuid2(),
      version: encoded(32),
      data: updateVaultSchema.body,
    }),
  ),
});

export type RegisterFinish = z.infer<typeof registerFinishSchema>;
export type RecoveryFinish = z.infer<typeof recoveryFinishSchema>;
export type ChangePasswordV2 = z.infer<typeof changePasswordSchema>;
