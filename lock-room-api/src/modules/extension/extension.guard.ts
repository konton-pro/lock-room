import { Elysia } from "elysia";
import { extensionConfig } from "@configs/extension.config";
import { ForbiddenException } from "@exceptions/forbidden.exception";
import { NotFoundException } from "@exceptions/not-found.exception";
import { UnauthorizedException } from "@exceptions/unauthorized.exception";
import { resolveSession } from "@plugins/auth/session/session.resolve";
import { EXTENSION_ERRORS } from "@modules/extension/extension.constants";

const BEARER = /^Bearer ([0-9a-f]{32})$/;

/**
 * Keeps other sites out, since a page cannot fake Origin. An extension allowed
 * to access this address can, so the token and sign-in are the real protection.
 */
export const extensionOnly = new Elysia({
  name: "plugin:extension-only",
}).onTransform({ as: "scoped" }, ({ request }) => {
  if (extensionConfig.origins.length === 0)
    throw new NotFoundException(
      `${request.method} - ${new URL(request.url).pathname} not found`,
    );
  const origin = request.headers.get("origin");
  // Browsers may leave Origin out of an extension's GET, which needs a token.
  const allowed = origin
    ? extensionConfig.origins.includes(origin)
    : request.method === "GET";
  if (!allowed) throw new ForbiddenException(EXTENSION_ERRORS.WRONG_ORIGIN);
});

/** Accepts only extension tokens. The site's cookie does not work here. */
export const extensionGuard = new Elysia({
  name: "plugin:extension-guard",
}).derive({ as: "scoped" }, async ({ request }) => {
  const token = BEARER.exec(request.headers.get("authorization") ?? "")?.[1];
  const session = token
    ? await resolveSession(request, "extension", token)
    : null;
  if (!session) throw new UnauthorizedException(EXTENSION_ERRORS.NO_SESSION);
  return { userId: session.userId, sessionIdHash: session.sessionIdHash };
});
