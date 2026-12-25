export type TwoFactorStatus = {
  enabled: boolean
  backupCodesLeft: number
}

export type TwoFactorSetup = {
  secret: string
  uri: string
}

export type BackupCodesResponse = {
  backupCodes: string[]
}
