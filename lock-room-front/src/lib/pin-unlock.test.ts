// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import {
  PIN_MAX_ATTEMPTS,
  clearPinUnlockRecord,
  decryptVaultKeyWithPin,
  encryptVaultKeyWithPin,
  hasPinUnlockRecord,
  isValidPin,
  loadPinUnlockRecord,
} from './pin-unlock'
import { clearPersistedVaultSession } from './vault-key-persistence'
import { authStore } from '@/stores/auth-store'
import { vaultKeyStore } from '@/stores/vault-key-store'

function createFakeIndexedDb() {
  const stores = new Map<string, Map<IDBValidKey, unknown>>()

  const makeRequest = <T>(getResult: () => T) => {
    const req = {
      result: undefined as unknown as T,
      onsuccess: null as null | (() => void),
      onerror: null as null | (() => void),
    }
    queueMicrotask(() => {
      req.result = getResult()
      req.onsuccess?.()
    })
    return req as unknown as IDBRequest<T>
  }

  return {
    open: () => {
      const req = {
        result: null as unknown as IDBDatabase,
        onupgradeneeded: null as null | (() => void),
        onsuccess: null as null | (() => void),
        onerror: null as null | (() => void),
        onblocked: null as null | (() => void),
      }
      queueMicrotask(() => {
        const db = {
          objectStoreNames: {
            contains: (name: string) => stores.has(name),
          },
          createObjectStore: (name: string) => {
            if (!stores.has(name)) stores.set(name, new Map())
          },
          transaction: (name: string) => {
            const map = stores.get(name) ?? new Map<IDBValidKey, unknown>()
            stores.set(name, map)
            const tx = {
              oncomplete: null as null | (() => void),
              onerror: null as null | (() => void),
              onabort: null as null | (() => void),
              objectStore: () => ({
                get: (key: IDBValidKey) => {
                  const r = makeRequest(() => map.get(key) ?? null)
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
                put: (value: unknown, key: IDBValidKey) => {
                  const r = makeRequest(() => {
                    map.set(key, value)
                    return key
                  })
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
                delete: (key: IDBValidKey) => {
                  const r = makeRequest(() => {
                    map.delete(key)
                    return undefined
                  })
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
              }),
            }
            return tx as unknown as IDBTransaction
          },
          close: () => undefined,
        } as unknown as IDBDatabase
        req.result = db
        req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req as unknown as IDBOpenDBRequest
    },
  } as unknown as IDBFactory
}

describe('PIN quick unlock crypto and store integration', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', createFakeIndexedDb())
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
  })

  afterEach(async () => {
    await clearPinUnlockRecord()
    await clearPersistedVaultSession()
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('validates 4-to-8-digit numeric PINs and encrypts the vault key with random salt and IV', async () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('12345678')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('123456789')).toBe(false)
    expect(isValidPin('12ab')).toBe(false)

    const vaultKeyHex = generateRandomKey()
    const first = await encryptVaultKeyWithPin(vaultKeyHex, '2580')
    const second = await encryptVaultKeyWithPin(vaultKeyHex, '2580')

    expect(first.salt).not.toBe(second.salt)
    expect(first.iv).not.toBe(second.iv)
    expect(JSON.stringify(first)).not.toContain(vaultKeyHex)
    expect(JSON.stringify(first)).not.toContain('2580')

    expect(await decryptVaultKeyWithPin(first, '2580')).toBe(vaultKeyHex)
    expect(await decryptVaultKeyWithPin(first, '0000')).toBeNull()
  })

  it('locks behind PIN without leaving an unwrapped key, enforces 5-attempt limit, and unlocks cleanly', async () => {
    const rawHex = generateRandomKey()
    await vaultKeyStore.unlock(rawHex, {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })
    const encrypted = await encryptVaultField(
      'secret-data',
      vaultKeyStore.requireKey(),
    )

    await vaultKeyStore.enablePin('4242')
    expect(await hasPinUnlockRecord()).toBe(true)

    // Lock preserving PIN (simulates auto-lock or tab reopen).
    vaultKeyStore.clearKey({ keepPin: true })
    expect(vaultKeyStore.getKey()).toBeNull()
    // Automatic no-PIN restore must NOT bypass the PIN.
    expect(await vaultKeyStore.restore()).toBe(false)

    // Wrong PIN decrements remaining attempts persistently.
    const firstFail = await vaultKeyStore.unlockWithPin('9999')
    expect(firstFail).toEqual({
      status: 'invalid',
      remainingAttempts: PIN_MAX_ATTEMPTS - 1,
    })

    // Correct PIN unlocks vault and resets failedAttempts to 0.
    const success = await vaultKeyStore.unlockWithPin('4242')
    expect(success).toEqual({ status: 'unlocked' })
    expect((await loadPinUnlockRecord())?.failedAttempts).toBe(0)
    expect(
      await decryptVaultField(
        encrypted.ciphertext,
        encrypted.iv,
        vaultKeyStore.requireKey(),
      ),
    ).toBe('secret-data')

    // Change PIN and verify old PIN no longer works.
    const changed = await vaultKeyStore.changePin('4242', '987654')
    expect(changed).toEqual({ status: 'updated' })

    vaultKeyStore.clearKey({ keepPin: true })
    for (let i = 1; i < PIN_MAX_ATTEMPTS; i++) {
      expect(await vaultKeyStore.unlockWithPin('4242')).toEqual({
        status: 'invalid',
        remainingAttempts: PIN_MAX_ATTEMPTS - i,
      })
    }

    // 5th wrong attempt wipes the PIN record completely.
    expect(await vaultKeyStore.unlockWithPin('4242')).toEqual({
      status: 'exhausted',
    })
    expect(await hasPinUnlockRecord()).toBe(false)
    expect(await vaultKeyStore.unlockWithPin('987654')).toEqual({
      status: 'missing',
    })
  })

  it('removes the local PIN on logout, vault rotation, or explicit disable', async () => {
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })

    await vaultKeyStore.enablePin('1357')
    expect(await hasPinUnlockRecord()).toBe(true)

    await vaultKeyStore.disablePin()
    expect(await hasPinUnlockRecord()).toBe(false)

    await vaultKeyStore.enablePin('1357')
    expect(await hasPinUnlockRecord()).toBe(true)

    // Password rotation clears local PIN.
    vaultKeyStore.notifyRotation('v-2')
    await Promise.resolve()
    expect(await hasPinUnlockRecord()).toBe(false)

    // Full clearKey (logout) clears local PIN.
    await vaultKeyStore.enablePin('2468')
    vaultKeyStore.clearKey()
    await Promise.resolve()
    expect(await hasPinUnlockRecord()).toBe(false)
  })
})
