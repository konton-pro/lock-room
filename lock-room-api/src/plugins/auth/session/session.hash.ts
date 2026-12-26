import { createHash } from "node:crypto";
import { UNKNOWN_VALUE } from "@plugins/auth/session/session.constants";
import type { SessionClient } from "@schema/user-sessions.schema";

export const hashSha256 = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

export const hashSessionId = (sessionId: string): string =>
  hashSha256(sessionId);

/**
 * Extension tokens hash differently, so a release that does not know the
 * client column can never take one for a site session.
 */
export const hashClientSession = (
  client: SessionClient,
  sessionId: string,
): string =>
  hashSessionId(client === "web" ? sessionId : `${client}:${sessionId}`);

export const hashUserAgent = (userAgent?: string | null): string =>
  hashSha256((userAgent ?? UNKNOWN_VALUE).trim());

export const generateSessionId = (): string =>
  crypto.randomUUID().replaceAll("-", "");
