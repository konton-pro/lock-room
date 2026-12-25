export const OPAQUE_FLOW_TTL_MS = {
  login: 60_000,
  register: 600_000,
  upgrade: 600_000,
  recovery: 600_000,
  reauth: 300_000,
  "two-factor": 300_000,
} as const;

export const OPAQUE_ERRORS = {
  INVALID_CREDENTIALS: "Invalid credentials",
  EMAIL_ALREADY_IN_USE: "Email already in use",
  FLOW_EXPIRED: "This sign-in step expired. Start again.",
  ALREADY_UPGRADED: "Account already uses the current sign-in",
  NOT_UPGRADED: "Account still uses the legacy sign-in",
  CONFIRMATION_FAILED: "Password confirmation failed",
  INCORRECT_PASSWORD: "Incorrect current password",
  INVALID_RECOVERY_KEY: "Invalid recovery key",
  VAULT_CHANGED: "Vault changed",
} as const;
