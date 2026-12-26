import {
  MAX_BODY_LENGTH,
  MAX_HEADER_LENGTH,
} from "@modules/extension/extension.constants";
import { updateVaultSchema } from "@modules/vault/vault.schema";

// The current entry format only. The site still accepts the older one.
export const createEntrySchema = updateVaultSchema.body
  .refine((data) => data.encryptedHeader.length <= MAX_HEADER_LENGTH, {
    message: "Header is too large",
  })
  .refine((data) => data.encryptedBody.length <= MAX_BODY_LENGTH, {
    message: "Body is too large",
  });
