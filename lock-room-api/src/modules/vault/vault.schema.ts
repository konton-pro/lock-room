import { z } from "zod";

// Exactly 12 bytes encoded as unpadded base64.
const clientIv = z.string().regex(/^[A-Za-z0-9+/]{16}$/);
const encryptedHeader = z.string().base64().min(24);

export const updateVaultHeaderSchema = {
  body: z
    .object({
      encryptedHeader,
      clientHeaderIv: clientIv,
      // Replaces the header only if this is still the IV of the saved one.
      expectedHeaderIv: clientIv.optional(),
    })
    .strict(),
};

export const updateVaultSchema = {
  body: z
    .object({
      encryptedHeader,
      clientHeaderIv: clientIv,
      encryptedBody: z.string().base64().min(24),
      clientIv,
    })
    .strict()
    .refine((data) => data.clientIv !== data.clientHeaderIv, {
      message: "Header and body IVs must differ",
    }),
};

export const storeVaultSchema = {
  body: z.union([
    z
      .object({
        encryptedHeader,
        encryptedBody: z.string().base64().min(24),
        clientIv,
        clientHeaderIv: clientIv,
      })
      .refine((data) => data.clientIv !== data.clientHeaderIv, {
        message: "Header and body IVs must differ",
      }),
    // Existing clients submit a single IV and a literal encrypted title.
    z.object({
      encryptedHeader: z.string(),
      encryptedBody: z.string(),
      clientIv: z.string(),
      clientHeaderIv: z.undefined().optional(),
    }),
  ]),
};

export const vaultParamsSchema = {
  params: z.object({
    id: z.string().cuid2(),
  }),
};
