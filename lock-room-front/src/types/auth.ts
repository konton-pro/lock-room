export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  vaultVersion?: string | null
  name: string
  encryptedMasterKey: string
  masterKeyIv: string
  masterKeyTag: string
  masterKeySalt: string
}

export type RegisterPayload = {
  name: string
  email: string
  password: string
  encryptedMasterKey: string
  masterKeyIv: string
  masterKeyTag: string
  masterKeySalt: string
  recoveryEncryptedPayload: string
  recoveryIv: string
  recoveryTag: string
  recoveryKeyHash: string
}

export type RegisterResponse = {
  id: string
  email: string
}

export type OpaqueRecovery = {
  recoveryEncryptedPayload: string
  recoveryIv: string
  recoveryTag: string
}

export type OpaqueCredential = {
  registrationRecord: string
  wrappedVaultKey: string
  wrappedVaultKeyIv: string
}

export type RegistrationStartResponse = {
  flowId: string
  accountId: string
  registrationResponse: string
}

export type OpaqueRegisterPayload = OpaqueCredential &
  OpaqueRecovery & {
    flowId: string
    name: string
    recoveryKeyHash: string
  }

export type LoginStartResponse =
  | { legacy: true }
  | { legacy: false; flowId: string; loginResponse: string }

export type OpaqueLoginResponse = {
  accountId: string
  name: string
  vaultVersion: string | null
  wrappedVaultKey: string
  wrappedVaultKeyIv: string
}

export type TwoFactorLoginResponse = OpaqueLoginResponse & {
  /** Wrong codes entered since the last accepted one. */
  failedCodes: number
}

export type LoginFinishResponse =
  | OpaqueLoginResponse
  | { twoFactorRequired: true; flowId: string }

export type UpgradeVerifyPayload = OpaqueCredential & {
  flowId: string
  startLoginRequest: string
}

export type ReauthFinishResponse = {
  reauthId: string
  registrationResponse?: string
}
