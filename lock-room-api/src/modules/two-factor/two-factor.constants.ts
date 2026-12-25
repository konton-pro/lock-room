export const BACKUP_CODE_COUNT = 10;
export const BACKUP_CODE_LENGTH = 10;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60_000;

export const TWO_FACTOR_ERRORS = {
  ALREADY_ENABLED: "Two-factor authentication is already enabled",
  NOT_ENABLED: "Two-factor authentication is not enabled",
  SETUP_REQUIRED: "Start the two-factor setup again",
  INVALID_CODE: "Invalid verification code",
  LOCKED: "Too many wrong codes. Try again in 15 minutes.",
} as const;
