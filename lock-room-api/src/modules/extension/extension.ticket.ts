import { createHmac } from "node:crypto";
import { extensionConfig } from "@configs/extension.config";
import { TICKET_TTL_SECONDS } from "@modules/extension/extension.constants";

/**
 * Tells the payment service which account is asking, without giving it the
 * extension's token. It only identifies the account and opens nothing.
 */
export const createAccessTicket = (accountId: string) => {
  const expiresAt = Math.floor(Date.now() / 1000) + TICKET_TTL_SECONDS;
  const claims = `${accountId}.${expiresAt}`;
  const signature = createHmac("sha256", extensionConfig.accessSecret)
    .update(`lock-room:extension-access:v1:${claims}`)
    .digest("base64url");
  return `${claims}.${signature}`;
};
