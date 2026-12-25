const doc = (tags: string, summary: string, description: string) => ({
  detail: { tags: [tags], summary, description },
});

export const registerStartDocs = doc(
  "Auth v2",
  "Start OPAQUE registration",
  "Allocates the account id and answers the client's registration request",
);
export const registerFinishDocs = doc(
  "Auth v2",
  "Finish OPAQUE registration",
  "Stores the registration record, the wrapped vault key and the recovery copy",
);
export const loginStartDocs = doc(
  "Auth v2",
  "Start OPAQUE login (KE1 → KE2)",
  "Returns legacy: true when the account still uses the v1 password sign-in",
);
export const loginFinishDocs = doc(
  "Auth v2",
  "Finish OPAQUE login (KE3)",
  "Verifies KE3, then opens a session and returns the wrapped vault key, or asks for a two-factor code",
);
export const upgradeStartDocs = doc(
  "Auth v2",
  "Start v1 → v2 upgrade",
  "Answers the registration request for the signed-in legacy account",
);
export const upgradeVerifyDocs = doc(
  "Auth v2",
  "Stage the upgrade candidate",
  "Stores the pending credential and starts an independent OPAQUE login against it",
);
export const upgradeCommitDocs = doc(
  "Auth v2",
  "Commit the upgrade",
  "Verifies the independent login and atomically replaces the legacy credential",
);
export const upgradeStatusDocs = doc(
  "Auth v2",
  "Check the upgrade result",
  "Lets a client whose commit response was lost learn whether the upgrade took effect",
);
export const reauthStartDocs = doc(
  "Auth v2",
  "Start re-authentication",
  "Proves the current password before a password change or two-factor setup",
);
export const reauthFinishDocs = doc(
  "Auth v2",
  "Finish re-authentication",
  "Verifies KE3 and answers the registration request when the password is changing",
);
export const changePasswordPrepareDocs = doc(
  "Auth v2",
  "Fetch the encrypted vault snapshot",
  "Requires a verified re-authentication",
);
export const changePasswordDocs = doc(
  "Auth v2",
  "Replace the credential and all encrypted entries",
  "Requires a verified re-authentication",
);
export const recoveryStartDocs = doc(
  "Recovery v2",
  "Start recovery-key reset",
  "Answers the registration request for the new password",
);
export const recoveryFinishDocs = doc(
  "Recovery v2",
  "Finish recovery-key reset",
  "Atomically stores the new credential and ends every session",
);
