import { encryptVaultField, decryptVaultField } from './vault-crypto'
import { generateRandomKey, importRawKey } from './keys'
import {
  generateRecoveryKey,
  hashRecoveryKey,
  encryptMasterKeyWithRecoveryKey,
} from './recovery-crypto'
import { unwrapMasterKey, wrapMasterKey } from './master-key'
import { unwrapVaultKey, wrapVaultKey } from './vault-key-wrap'
import type { OpaqueReauth } from '@/lib/opaque-reauth'
import type {
  OpaquePasswordChange,
  OpaqueSnapshot,
  PasswordChange,
  Snapshot,
  VaultRotation,
} from '@/services/password-change'

type Progress = (done: number, total: number) => void

async function rotateVault(
  oldKeyHex: string,
  snapshot: Pick<Snapshot, 'changeId' | 'entries'>,
  progress: Progress,
) {
  const masterKey = generateRandomKey()
  const recoveryKey = generateRecoveryKey()
  const [oldKey, key, recoveryKeyHash, recovery] = await Promise.all([
    importRawKey(oldKeyHex),
    importRawKey(masterKey),
    hashRecoveryKey(recoveryKey),
    encryptMasterKeyWithRecoveryKey(masterKey, recoveryKey),
  ])

  const entries: VaultRotation['entries'] = []
  progress(0, snapshot.entries.length)
  for (const entry of snapshot.entries) {
    const header = await decryptVaultField(
      entry.encryptedHeader,
      entry.clientHeaderIv ?? entry.clientIv,
      oldKey,
    )
    const body = await decryptVaultField(
      entry.encryptedBody,
      entry.clientIv,
      oldKey,
    )
    const text = entry.clientHeaderIv
      ? header
      : JSON.stringify({ v: 1, title: header, icon: 'auto' })
    const [nextHeader, nextBody] = await Promise.all([
      encryptVaultField(text, key),
      encryptVaultField(body, key),
    ])
    entries.push({
      cuid: entry.cuid,
      version: entry.version,
      data: {
        encryptedHeader: nextHeader.ciphertext,
        clientHeaderIv: nextHeader.iv,
        encryptedBody: nextBody.ciphertext,
        clientIv: nextBody.iv,
      },
    })
    progress(entries.length, snapshot.entries.length)
  }

  const rotation: VaultRotation = {
    changeId: snapshot.changeId,
    recoveryKeyHash,
    recoveryEncryptedPayload: recovery.encrypted,
    recoveryIv: recovery.iv,
    recoveryTag: recovery.tag,
    entries,
  }
  return { masterKey, generatedKey: recoveryKey, rotation }
}

export async function reencryptVault(
  snapshot: Snapshot,
  currentPassword: string,
  newPassword: string,
  progress: Progress,
) {
  const oldKey = await unwrapMasterKey(snapshot, currentPassword)
  const { masterKey, generatedKey, rotation } = await rotateVault(
    oldKey,
    snapshot,
    progress,
  )
  const payload: PasswordChange = {
    ...rotation,
    currentPassword,
    newPassword,
    ...(await wrapMasterKey(masterKey, newPassword)),
  }
  return { oldKey, masterKey, generatedKey, payload }
}

export async function reencryptOpaqueVault(
  snapshot: OpaqueSnapshot,
  accountId: string,
  reauth: OpaqueReauth,
  progress: Progress,
) {
  const oldKey = await unwrapVaultKey(reauth.exportKey, accountId, snapshot)
  const { masterKey, generatedKey, rotation } = await rotateVault(
    oldKey,
    snapshot,
    progress,
  )
  const payload: OpaquePasswordChange = {
    ...rotation,
    reauthId: reauth.reauthId,
    registrationRecord: reauth.registrationRecord,
    ...(await wrapVaultKey(reauth.newExportKey, accountId, masterKey)),
  }
  return { oldKey, masterKey, generatedKey, payload }
}
