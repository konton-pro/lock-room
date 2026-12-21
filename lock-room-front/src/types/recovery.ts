export type StoreRecoveryPayload = {
  encryptedPayload: string
  iv: string
  tag: string
  recoveryKeyHash: string
}

export type StoreRecoveryResponse = {
  cuid: string
}

export type RecoveryStatusResponse = {
  hasRecoveryKey: boolean
  createdAt: string | null
}

export type VerifyRecoveryPayload = {
  email: string
  recoveryKeyHash: string
}

export type VerifyRecoveryResponse = {
  vaultVersion?: string | null
  encryptedPayload: string
  iv: string
  tag: string
}

export type ResetRecoveryPayload = {
  vaultVersion?: string | null
  email: string
  recoveryKeyHash: string
  newPassword: string
  newEncryptedPayload: string
  newIv: string
  newTag: string
  newEncryptedMasterKey: string
  newMasterKeyIv: string
  newMasterKeyTag: string
  newMasterKeySalt: string
}

export type OpaqueRecoveryResetPayload = {
  flowId: string
  vaultVersion: string | null
  registrationRecord: string
  wrappedVaultKey: string
  wrappedVaultKeyIv: string
  recoveryEncryptedPayload: string
  recoveryIv: string
  recoveryTag: string
}
