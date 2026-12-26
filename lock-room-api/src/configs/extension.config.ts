const MIN_SECRET_LENGTH = 32;

const accessSecret = process.env.EXTENSION_ACCESS_SECRET ?? "";
const isSecretUsable =
  !accessSecret || accessSecret.length >= MIN_SECRET_LENGTH;
// A mistake here must not stop the site, so it only turns the extension off.
if (!isSecretUsable)
  console.error(
    `EXTENSION_ACCESS_SECRET needs at least ${MIN_SECRET_LENGTH} characters. The extension is off.`,
  );

const origins = (process.env.EXTENSION_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const extensionConfig = {
  // Empty turns every extension route off.
  origins: isSecretUsable ? origins : [],
  // Empty lets every account use the extension.
  accessSecret,
};
