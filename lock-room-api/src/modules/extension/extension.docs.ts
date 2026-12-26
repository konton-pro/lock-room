const doc = (summary: string, description: string) => ({
  detail: { tags: ["Extension"], summary, description },
});

export const loginStartDocs = doc(
  "Start an extension sign-in",
  "Same OPAQUE exchange as the site",
);
export const loginFinishDocs = doc(
  "Finish an extension sign-in",
  "Returns an extension token, or a two-factor challenge",
);
export const loginCodeDocs = doc(
  "Finish a two-factor extension sign-in",
  "Verifies the code and returns an extension token",
);
export const listDocs = doc(
  "List vault entries for the extension",
  "Encrypted headers only",
);
export const retrieveDocs = doc(
  "Read a vault entry from the extension",
  "Encrypted header and body",
);
export const createDocs = doc(
  "Add a vault entry from the extension",
  "Adds an encrypted entry. Limited per account, and entries cannot be changed or deleted here",
);
export const ticketDocs = doc(
  "Identify the account to the payment service",
  "Returns a signed ticket that lasts five minutes. Only while access is controlled",
);
export const logoutDocs = doc(
  "Sign the extension out",
  "Ends the extension session. The site stays signed in",
);
export const statusDocs = doc(
  "Extension connection",
  "Tells the site whether the extension is available and connected, and when it was last used",
);
export const disconnectDocs = doc(
  "Disconnect the extension",
  "Ends the extension session from the site",
);
