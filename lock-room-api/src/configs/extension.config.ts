// Empty turns every extension route off.
export const extensionConfig = {
  origins: (process.env.EXTENSION_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
