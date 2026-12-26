export const EXTENSION_ERRORS = {
  WRONG_ORIGIN: "Only the Lock Room extension can use this route",
  NO_SESSION: "Sign in to the extension again",
  NO_ACCESS: "This account does not have access to the extension yet",
  TOO_MANY_ENTRIES: "Too many new entries. Try again in a minute.",
} as const;

// Limits how much a stolen token could add to a vault.
export const MAX_ENTRIES_PER_MINUTE = 10;
export const MAX_HEADER_LENGTH = 16_384;
export const MAX_BODY_LENGTH = 131_072;
