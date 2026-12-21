export const opaqueConfig = {
  serverSetup: process.env.OPAQUE_SERVER_SETUP ?? "",
  legacyLogin: process.env.LEGACY_LOGIN_ENABLED !== "false",
};
