import { describe, expect, it, vi } from 'vitest'
import { generateRandomKey, importRawKey } from './keys'
import { unwrapMasterKey, wrapMasterKey } from './master-key'
import { reencryptVault } from './password-change'
import { decryptMasterKeyWithRecoveryKey } from './recovery-crypto'
import { encryptVaultField, decryptVaultField } from './vault-crypto'
import { parseHeader, encryptHeader } from '@/lib/vault-header'
import type { Snapshot } from '@/services/password-change'

const oldPassword = 'old-password'
const newPassword = 'new-password'
const secret = 'dados 🔒'.repeat(20000)
async function fixture() {
  const oldKey = generateRandomKey()
  const key = await importRawKey(oldKey)
  const header = await encryptHeader(
    { title: 'Example', icon: 'mail', favorite: true, tags: ['work'] },
    key,
  )
  const body = await encryptVaultField(secret, key)
  // A literal legacy title, without a separate header IV.
  const legacy = await encryptVaultField('Example', key)
  const common = { version: 'version', createdAt: '' }
  const snapshot: Snapshot = {
    ...(await wrapMasterKey(oldKey, oldPassword)),
    changeId: crypto.randomUUID(),
    previousVersion: null,
    entries: [
      {
        ...common,
        cuid: 'modern',
        ...header,
        encryptedBody: body.ciphertext,
        clientIv: body.iv,
      },
      {
        ...common,
        cuid: 'legacy',
        encryptedHeader: legacy.ciphertext,
        encryptedBody: legacy.ciphertext,
        clientIv: legacy.iv,
      },
    ],
  }
  return { snapshot, oldKey }
}

describe('vault rotation', () => {
  it('opens both formats with the new password and recovery key, preserving content and icons', async () => {
    const { snapshot, oldKey } = await fixture()
    const progress = vi.fn()
    const { payload, masterKey, generatedKey } = await reencryptVault(
      snapshot,
      oldPassword,
      newPassword,
      progress,
    )
    expect(progress.mock.calls).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ])
    expect(masterKey).not.toBe(oldKey)
    expect(await unwrapMasterKey(payload, newPassword)).toBe(masterKey)
    await expect(unwrapMasterKey(payload, oldPassword)).rejects.toThrow()
    expect(
      await decryptMasterKeyWithRecoveryKey(
        payload.recoveryEncryptedPayload,
        payload.recoveryIv,
        payload.recoveryTag,
        generatedKey,
      ),
    ).toBe(masterKey)
    const [nextKey, previousKey] = await Promise.all([
      importRawKey(masterKey),
      importRawKey(oldKey),
    ])
    for (const { cuid, data } of payload.entries) {
      expect(data.clientHeaderIv).not.toBe(data.clientIv)
      const title = await decryptVaultField(
        data.encryptedHeader,
        data.clientHeaderIv,
        nextKey,
      )
      expect(parseHeader(title, false)).toEqual({
        title: 'Example',
        icon: cuid === 'modern' ? 'mail' : 'auto',
        favorite: cuid === 'modern',
        tags: cuid === 'modern' ? ['work'] : [],
      })
      expect(
        await decryptVaultField(data.encryptedBody, data.clientIv, nextKey),
      ).toBe(cuid === 'modern' ? secret : 'Example')
      await expect(
        decryptVaultField(data.encryptedBody, data.clientIv, previousKey),
      ).rejects.toThrow()
    }
    const json = JSON.stringify(payload)
    for (const sensitive of [
      masterKey,
      generatedKey,
      oldKey,
      'Example',
      'dados',
    ])
      expect(json).not.toContain(sensitive)
  })
  it('aborts on a damaged entry before producing any upload', async () => {
    const { snapshot } = await fixture()
    snapshot.entries[1].encryptedBody = snapshot.entries[0].encryptedBody
    const progress = vi.fn()
    await expect(
      reencryptVault(snapshot, oldPassword, newPassword, progress),
    ).rejects.toThrow()
    expect(progress).toHaveBeenLastCalledWith(1, 2)
  })
})
