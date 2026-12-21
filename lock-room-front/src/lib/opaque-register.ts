import { generateRandomKey } from '@/lib/crypto/keys'
import { opaqueClient } from '@/lib/crypto/opaque'
import { wrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import {
  encryptMasterKeyWithRecoveryKey,
  generateRecoveryKey,
  hashRecoveryKey,
} from '@/lib/crypto/recovery-crypto'
import { finishRegistration, startRegistration } from '@/services/opaque-auth'

export const registerWithOpaque = async (
  name: string,
  email: string,
  password: string,
) => {
  const registration = await opaqueClient.startRegistration(password)
  const started = await startRegistration(
    email,
    registration.registrationRequest,
  )
  const { registrationRecord, exportKey } =
    await opaqueClient.finishRegistration(
      registration.clientRegistrationState,
      started.registrationResponse,
      password,
    )
  const vaultKey = generateRandomKey()
  const recoveryKey = generateRecoveryKey()
  const [wrapped, recoveryKeyHash, recovery] = await Promise.all([
    wrapVaultKey(exportKey, started.accountId, vaultKey),
    hashRecoveryKey(recoveryKey),
    encryptMasterKeyWithRecoveryKey(vaultKey, recoveryKey),
  ])
  await finishRegistration({
    flowId: started.flowId,
    name,
    registrationRecord,
    ...wrapped,
    recoveryKeyHash,
    recoveryEncryptedPayload: recovery.encrypted,
    recoveryIv: recovery.iv,
    recoveryTag: recovery.tag,
  })
  return recoveryKey
}
