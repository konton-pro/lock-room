import { opaqueClient } from '@/lib/crypto/opaque'
import { wrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import {
  encryptMasterKeyWithRecoveryKey,
  hashRecoveryKey,
} from '@/lib/crypto/recovery-crypto'
import { finishRecoveryReset, startRecoveryReset } from '@/services/opaque-auth'

export type RecoveryReset = {
  email: string
  recoveryKey: string
  vaultKeyHex: string
  vaultVersion: string | null
  newPassword: string
}

export const resetWithRecoveryKey = async ({
  email,
  recoveryKey,
  vaultKeyHex,
  vaultVersion,
  newPassword,
}: RecoveryReset): Promise<void> => {
  const recoveryKeyHash = await hashRecoveryKey(recoveryKey)
  const registration = await opaqueClient.startRegistration(newPassword)
  const started = await startRecoveryReset({
    email,
    recoveryKeyHash,
    registrationRequest: registration.registrationRequest,
  })
  const { registrationRecord, exportKey } =
    await opaqueClient.finishRegistration(
      registration.clientRegistrationState,
      started.registrationResponse,
      newPassword,
    )
  const [wrapped, recovery] = await Promise.all([
    wrapVaultKey(exportKey, started.accountId, vaultKeyHex),
    encryptMasterKeyWithRecoveryKey(vaultKeyHex, recoveryKey),
  ])
  await finishRecoveryReset({
    flowId: started.flowId,
    vaultVersion,
    registrationRecord,
    ...wrapped,
    recoveryEncryptedPayload: recovery.encrypted,
    recoveryIv: recovery.iv,
    recoveryTag: recovery.tag,
  })
}
