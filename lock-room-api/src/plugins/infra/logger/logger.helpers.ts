const SENSITIVE_FIELDS = new Set([
  "password",
  "currentPassword",
  "encryptedMasterKey",
  "recoveryEncryptedPayload",
  "entries",
  "newPassword",
  "token",
  "ticket",
  "secret",
  "recoveryKeyHash",
  "encryptedPayload",
  "encryptedHeader",
  "encryptedBody",
  "newEncryptedPayload",
  "clientIv",
  "iv",
  "tag",
  "newIv",
  "newTag",
  "registrationRequest",
  "registrationRecord",
  "startLoginRequest",
  "finishLoginRequest",
  "wrappedVaultKey",
  "wrappedVaultKeyIv",
  "recoveryIv",
  "recoveryTag",
  "clientHeaderIv",
]);

const CREDENTIAL_PATH_PREFIXES = ["/auth/", "/recovery/", "/v2/", "/extension/"];

const redactSensitiveFields = (value: unknown): unknown => {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redactSensitiveFields);

  return Object.fromEntries(
    Object.entries(value).map(([key, fieldValue]) => [
      key,
      SENSITIVE_FIELDS.has(key)
        ? "[redacted]"
        : redactSensitiveFields(fieldValue),
    ]),
  );
};

const isJsonRequest = (request: Request) =>
  (request.headers.get("content-type") ?? "").includes("application/json");

const HEADER_ALLOWLIST = new Set([
  "host",
  "origin",
  "referer",
  "user-agent",
  "x-forwarded-for",
  "x-real-ip",
  "x-forwarded-proto",
  "content-type",
  "authorization",
  "cookie",
]);

export const sanitizeHeaders = (headers: Headers): Record<string, string> => {
  const sanitized: Record<string, string> = {};

  headers.forEach((value, key) => {
    if (!HEADER_ALLOWLIST.has(key)) return;
    sanitized[key] =
      key === "authorization" || key === "cookie" ? "[redacted]" : value;
  });

  return sanitized;
};

export const parseBody = (request: Request): Promise<unknown> =>
  isJsonRequest(request) &&
  !CREDENTIAL_PATH_PREFIXES.some((prefix) =>
    new URL(request.url).pathname.startsWith(prefix),
  )
    ? request
        .clone()
        .json()
        .then(redactSensitiveFields)
        .catch(() => null)
    : Promise.resolve(null);
