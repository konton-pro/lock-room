import type { SessionClient } from "@schema/user-sessions.schema";

export type MasterKeyData = {
  encryptedMasterKey: string;
  masterKeyIv: string;
  masterKeyTag: string;
  masterKeySalt: string;
};

export type RecoveryKeyData = {
  encryptedPayload: string;
  iv: string;
  tag: string;
  recoveryKeyHash: string;
};

export type SessionInput = {
  client: SessionClient;
  userCuid: string;
  verifiedHash: string;
  sessionIdHash: string;
  ipSubnet: string;
  userAgentHash: string;
  expiresAt: Date;
};
