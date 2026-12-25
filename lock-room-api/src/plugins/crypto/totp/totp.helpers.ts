import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  BASE32_ALPHABET,
  TOTP_DIGITS,
  TOTP_ISSUER,
  TOTP_PERIOD_SECONDS,
  TOTP_SECRET_BYTES,
  TOTP_WINDOW,
} from "@plugins/crypto/totp/totp.constants";

export const toBase32 = (bytes: Buffer): string => {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += BASE32_ALPHABET[(value >>> bits) & 31];
    }
  }
  return bits > 0
    ? output + BASE32_ALPHABET[(value << (5 - bits)) & 31]
    : output;
};

// RFC 6238 with HMAC-SHA-1, the only variant every authenticator app supports.
export const totpCode = (secret: Buffer, step: number): string => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", secret).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
};

export const currentStep = (now = Date.now()): number =>
  Math.floor(now / 1000 / TOTP_PERIOD_SECONDS);

/** Returns the matching step, or null when wrong or not newer than `after`. */
export const matchTotp = (
  secret: Buffer,
  code: string,
  after = 0,
  now = Date.now(),
): number | null => {
  const given = Buffer.from(code);
  const center = currentStep(now);
  let matched: number | null = null;
  for (let step = center - TOTP_WINDOW; step <= center + TOTP_WINDOW; step++) {
    const expected = Buffer.from(totpCode(secret, step));
    if (
      given.length === expected.length &&
      timingSafeEqual(given, expected) &&
      step > after
    )
      matched ??= step;
  }
  return matched;
};

export const generateTotpSecret = (): Buffer => randomBytes(TOTP_SECRET_BYTES);

export const totpUri = (secret: Buffer, email: string): string => {
  const label = `${encodeURIComponent(TOTP_ISSUER)}:${encodeURIComponent(email)}`;
  return (
    `otpauth://totp/${label}?secret=${toBase32(secret)}` +
    `&issuer=${encodeURIComponent(TOTP_ISSUER)}&algorithm=SHA1` +
    `&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD_SECONDS}`
  );
};
