const MIN_SECRET_LENGTH = 32;

const accessSecret = process.env.EXTENSION_ACCESS_SECRET ?? "";
if (accessSecret && accessSecret.length < MIN_SECRET_LENGTH)
  throw new Error(
    `EXTENSION_ACCESS_SECRET needs at least ${MIN_SECRET_LENGTH} characters`,
  );

export const extensionConfig = {
  // Empty turns every extension route off.
  origins: (process.env.EXTENSION_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  // Empty lets every account use the extension.
  accessSecret,
};
