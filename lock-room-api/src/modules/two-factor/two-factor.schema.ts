import { z } from "zod";

const normalized = z
  .string()
  .max(32)
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase());

const totpCode = normalized.pipe(z.string().regex(/^\d{6}$/));
// Six digits from the app, or a ten-character backup code.
const anyCode = normalized.pipe(z.string().regex(/^(?:\d{6}|[A-Z2-7]{10})$/));

export const setupSchema = z.strictObject({ reauthId: z.uuid() });
export const enableSchema = z.strictObject({ code: totpCode });
export const codeSchema = z.strictObject({ code: anyCode });
export const loginCodeSchema = z.strictObject({
  flowId: z.uuid(),
  code: anyCode,
});
