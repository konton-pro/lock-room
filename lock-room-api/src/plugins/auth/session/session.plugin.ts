import { Elysia } from "elysia";
import { UnauthorizedException } from "@exceptions/unauthorized.exception";
import {
  buildClearSessionCookie,
  buildSessionCookie,
  extractSessionId,
} from "@plugins/auth/session/session.cookie";
import { resolveSession } from "@plugins/auth/session/session.resolve";

const MISSING_SESSION = "Missing session";
const INVALID_SESSION = "Invalid session";

export const sessionGuard = new Elysia({ name: "plugin:session-guard" }).derive(
  { as: "scoped" },
  async ({ request, set }) => {
    const sessionId = extractSessionId(request.headers.get("cookie"));

    if (!sessionId) {
      set.headers["set-cookie"] = buildClearSessionCookie();
      throw new UnauthorizedException(MISSING_SESSION);
    }

    const session = await resolveSession(request, "web", sessionId);

    if (!session) {
      set.headers["set-cookie"] = buildClearSessionCookie();
      throw new UnauthorizedException(INVALID_SESSION);
    }

    const { userId, sessionIdHash, expiresAt } = session;
    set.headers["set-cookie"] = buildSessionCookie(sessionId, expiresAt);

    return { userId, sessionId, sessionIdHash };
  },
);
