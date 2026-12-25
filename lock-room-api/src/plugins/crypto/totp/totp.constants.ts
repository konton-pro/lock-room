export const TOTP_ISSUER = "Lock Room";
export const TOTP_DIGITS = 6;
export const TOTP_PERIOD_SECONDS = 30;
// Accept one step either side to tolerate clock drift.
export const TOTP_WINDOW = 1;
export const TOTP_SECRET_BYTES = 20;
export const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
