import { rateLimit, DefaultContext } from "elysia-rate-limit";
import { serverConfig } from "@configs/server.config";
import { rateLimitHelpers } from "@plugins/infra/rate-limit/rate-limit.helpers";

const SESSION_SCOPED = [
  "/auth/change-password",
  "/v2/auth/change-password",
  "/v2/auth/reauth",
  "/v2/auth/upgrade",
  "/v2/auth/two-factor",
];

export const rateLimitAuthPlugin = rateLimit({
  duration: 60_000,
  max: serverConfig.maxAuthRequestsPerMinute,
  countFailedRequest: true,
  scoping: "scoped",
  context: new DefaultContext(),
  // Keep status checks and sign-out available after a failed attempt.
  // OPAQUE finish steps need a single-use flow from a rate-limited start.
  // Two-factor sign-in codes are limited per account instead.
  skip: (req) =>
    [
      "/auth/change-password/status",
      "/auth/logout",
      "/v2/auth/upgrade/status",
      "/v2/auth/login/finish",
      "/v2/auth/login/two-factor",
      "/extension/login/finish",
      "/extension/login/two-factor",
      "/v2/auth/two-factor",
      "/v2/auth/register/finish",
      "/v2/recovery/reset/finish",
    ].includes(new URL(req.url).pathname),
  generator: (req) => {
    const path = new URL(req.url).pathname;
    const scope = SESSION_SCOPED.find((prefix) => path.startsWith(prefix));
    return scope
      ? `${rateLimitHelpers.generateKey(req)}:${scope}`
      : `ip:${rateLimitHelpers.extractIp(req)}`;
  },
});
