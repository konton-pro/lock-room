import { describe, expect, it } from 'vitest'
import { generateRandomKey } from './keys'
import { unwrapVaultKey, wrapVaultKey } from './vault-key-wrap'

const exportKey = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(64))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

describe('vault key wrap', () => {
  it('opens only with the same export key and account id', async () => {
    const key = exportKey()
    const vaultKey = generateRandomKey()
    const wrapped = await wrapVaultKey(key, 'account-a', vaultKey)
    expect(await unwrapVaultKey(key, 'account-a', wrapped)).toBe(vaultKey)
    await expect(unwrapVaultKey(key, 'account-b', wrapped)).rejects.toThrow()
    await expect(
      unwrapVaultKey(exportKey(), 'account-a', wrapped),
    ).rejects.toThrow()
    expect(JSON.stringify(wrapped)).not.toContain(vaultKey)
  })
})
