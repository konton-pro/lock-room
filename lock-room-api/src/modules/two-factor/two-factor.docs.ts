const doc = (summary: string, description: string) => ({
  detail: { tags: ["Two-factor"], summary, description },
});

export const statusDocs = doc(
  "Two-factor status",
  "Tells whether two-factor is on and how many backup codes are left",
);
export const setupDocs = doc(
  "Start two-factor setup",
  "Requires a verified re-authentication. Returns a new secret, inactive until confirmed",
);
export const enableDocs = doc(
  "Enable two-factor",
  "Confirms the first authenticator code and returns the backup codes once",
);
export const disableDocs = doc(
  "Disable two-factor",
  "Requires an authenticator or backup code",
);
export const backupCodesDocs = doc(
  "Replace the backup codes",
  "Requires an authenticator or backup code. Every previous backup code stops working",
);
export const loginCodeDocs = doc(
  "Finish a two-factor sign-in",
  "Verifies the code, opens a session and returns the wrapped vault key and the number of wrong codes since the last accepted one",
);
