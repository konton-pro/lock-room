export const EXTENSION_ERRORS = {
  WRONG_ORIGIN: "Only the Lock Room extension can use this route",
  NO_SESSION: "Sign in to the extension again",
  NO_ACCESS: "This account does not have access to the extension yet",
  ACCESS_IS_OPEN: "Every account can use the extension on this server",
  TOO_MANY_ENTRIES: "Too many new entries. Try again in a minute.",
} as const;

// Limits how much a stolen token could add to a vault.
export const MAX_ENTRIES_PER_MINUTE = 10;
export const TICKET_TTL_SECONDS = 300;
export const MAX_HEADER_LENGTH = 16_384;
export const MAX_BODY_LENGTH = 131_072;
