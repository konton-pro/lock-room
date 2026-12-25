import { authRepository } from "@modules/auth/auth.repository";
import {
  generateSessionId,
  hashClientSession,
  hashUserAgent,
} from "@plugins/auth/session/session.hash";
import { resolveSubnet } from "@plugins/auth/session/session.network";
import { getSessionExpiresAt } from "@plugins/auth/session/session.time";
import type { SessionClient } from "@schema/user-sessions.schema";

export const openSession = async (
  request: Request,
  client: SessionClient,
  account: { userCuid: string; verifiedHash: string; codeVerified: boolean },
) => {
  const sessionId = generateSessionId();
  const expiresAt = getSessionExpiresAt();
  await authRepository.createSession({
    ...account,
    client,
    sessionIdHash: hashClientSession(client, sessionId),
    ipSubnet: resolveSubnet(request),
    userAgentHash: hashUserAgent(request.headers.get("user-agent")),
    expiresAt,
  });
  return { sessionId, expiresAt };
};

/** Returns null, and ends the session, when it is used from somewhere else. */
export const resolveSession = async (
  request: Request,
  client: SessionClient,
  sessionId: string,
) => {
  const sessionIdHash = hashClientSession(client, sessionId);
  const session = await authRepository.findActiveSessionByHash(
    sessionIdHash,
    client,
    new Date(),
  );
  if (!session) return null;

  const sameDevice =
    session.ipSubnet === resolveSubnet(request) &&
    session.userAgentHash === hashUserAgent(request.headers.get("user-agent"));
  const user = sameDevice
    ? await authRepository.findById(session.userId)
    : null;
  if (!user) {
    await authRepository.deleteSessionByHash(sessionIdHash);
    return null;
  }

  const expiresAt = getSessionExpiresAt();
  await authRepository.touchSessionByHash(sessionIdHash, expiresAt);
  return { userId: user.cuid, sessionIdHash, expiresAt };
};
