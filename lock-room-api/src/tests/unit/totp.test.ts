import { describe, expect, it } from "bun:test";
import {
  matchTotp,
  toBase32,
  totpCode,
  totpUri,
} from "@plugins/crypto/totp/totp.helpers";

const secret = Buffer.from("12345678901234567890");

describe("TOTP", () => {
  it("segue os vetores SHA-1 da RFC 6238", () => {
    for (const [seconds, code] of [
      [59, "287082"],
      [1111111109, "081804"],
      [1111111111, "050471"],
      [1234567890, "005924"],
      [2000000000, "279037"],
      [20000000000, "353130"],
    ] as const)
      expect(totpCode(secret, Math.floor(seconds / 30))).toBe(code);
  });

  it("codifica em base32 como a RFC 4648", () => {
    expect(toBase32(Buffer.from("f"))).toBe("MY");
    expect(toBase32(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(toBase32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  });

  it("tolera um passo de diferença e recusa passos já usados", () => {
    const now = 1_234_567_890_000;
    const step = Math.floor(now / 30_000);
    for (const offset of [-1, 0, 1])
      expect(matchTotp(secret, totpCode(secret, step + offset), 0, now)).toBe(
        step + offset,
      );
    for (const offset of [-2, 2])
      expect(
        matchTotp(secret, totpCode(secret, step + offset), 0, now),
      ).toBeNull();
    expect(matchTotp(secret, totpCode(secret, step), step, now)).toBeNull();
  });

  it("gera uma URI que os apps autenticadores entendem", () => {
    const uri = new URL(totpUri(secret, "ada+1@example.com"));
    expect(uri.protocol).toBe("otpauth:");
    expect(decodeURIComponent(uri.pathname)).toEndWith(
      "Lock Room:ada+1@example.com",
    );
    expect(uri.searchParams.get("secret")).toBe(toBase32(secret));
    expect(uri.searchParams.get("issuer")).toBe("Lock Room");
  });
});
