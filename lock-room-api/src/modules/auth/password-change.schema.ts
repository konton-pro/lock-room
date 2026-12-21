import { z } from "zod";
import { updateVaultSchema } from "@modules/vault/vault.schema";

const keyHash = z.string().regex(/^[a-f0-9]{64}$/);
const encoded = (bytes: number) =>
  z
    .string()
    .base64()
    .refine((value) => Buffer.byteLength(value, "base64") === bytes);

export const preparePasswordChange = z.strictObject({
  currentPassword: z.string().min(1),
});

export const passwordChangeStatus = z.strictObject({
  changeId: z.uuid(),
  previousVersion: z.uuid().nullable(),
});

export const changePassword = z
  .strictObject({
    changeId: z.uuid(),
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    encryptedMasterKey: encoded(64),
    masterKeySalt: encoded(16),
    masterKeyIv: encoded(12),
    masterKeyTag: encoded(16),
    recoveryEncryptedPayload: encoded(64),
    recoveryIv: encoded(12),
    recoveryTag: encoded(16),
    recoveryKeyHash: keyHash,
    entries: z.array(
      z.strictObject({
        cuid: z.cuid2(),
        version: encoded(32),
        data: updateVaultSchema.body,
      }),
    ),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ["newPassword"],
    message: "Choose a different password",
  });

export type ChangePassword = z.infer<typeof changePassword>;

export type PasswordChangeInput = Pick<
  ChangePassword,
  | "changeId"
  | "recoveryEncryptedPayload"
  | "recoveryIv"
  | "recoveryTag"
  | "recoveryKeyHash"
  | "entries"
>;
