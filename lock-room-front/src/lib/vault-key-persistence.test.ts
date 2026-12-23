// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetAutoLockMinutes, saveAutoLockMinutes } from './auto-lock'
import { generateRandomKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import {
  clearPersistedVaultSession,
  isPersistedSessionExpired,
  loadPersistedVaultSession,
  savePersistedVaultSession,
} from './vault-key-persistence'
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

  const fakeIdb = {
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

  return { fakeIdb, stores }
}

describe('vault-key persistence with auto-lock TTL', () => {
  beforeEach(() => {
    const { fakeIdb } = createFakeIndexedDb()
    vi.stubGlobal('indexedDB', fakeIdb)
    resetAutoLockMinutes()
    saveAutoLockMinutes(15)
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
  })

  afterEach(async () => {
    await clearPersistedVaultSession()
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
    resetAutoLockMinutes()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('persists a non-extractable CryptoKey across tab reopen within the auto-lock window', async () => {
    const rawHex = generateRandomKey()
    await vaultKeyStore.unlock(rawHex, {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })

    const activeKey = vaultKeyStore.requireKey()
    expect(activeKey.extractable).toBe(false)
    const encrypted = await encryptVaultField('hello vault', activeKey)

    // Simulate closing the tab: memory is cleared, IndexedDB record stays.
    const persisted = await loadPersistedVaultSession(15)
    expect(persisted).not.toBeNull()
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
    await savePersistedVaultSession(persisted!)

    expect(vaultKeyStore.getKey()).toBeNull()
    expect(authStore.getName()).toBeNull()

    // Reopen tab 10 minutes later (< 15 min timeout) -> restores seamlessly.
    const restored = await vaultKeyStore.restore(
      persisted!.lastActivityAt + 10 * 60_000,
    )
    expect(restored).toBe(true)
    expect(vaultKeyStore.getAccountId()).toBe('acc-1')
    expect(vaultKeyStore.getVersion()).toBe('v-1')
    expect(authStore.getName()).toBe('David')
    expect(
      await decryptVaultField(
        encrypted.ciphertext,
        encrypted.iv,
        vaultKeyStore.requireKey(),
      ),
    ).toBe('hello vault')
  })

  it('expires and deletes the persisted key when the tab was closed past the auto-lock timeout', async () => {
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })
    const persisted = await loadPersistedVaultSession(15)
    expect(persisted).not.toBeNull()

    // Simulate closing tab without clearing IndexedDB.
    vaultKeyStore.clearKey()
    await savePersistedVaultSession(persisted!)

    // Reopen 16 minutes later (> 15 min timeout) -> expired & wiped.
    const restored = await vaultKeyStore.restore(
      persisted!.lastActivityAt + 16 * 60_000,
    )
    expect(restored).toBe(false)
    expect(vaultKeyStore.getKey()).toBeNull()
    expect(await loadPersistedVaultSession(0)).toBeNull()
  })

  it('keeps the persisted key when auto-lock is Never (0) and wipes it on clearKey', async () => {
    saveAutoLockMinutes(0)
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: null,
      accountId: 'acc-2',
      authVersion: 2,
      name: 'Ada',
    })
    const persisted = await loadPersistedVaultSession(0)
    expect(persisted).not.toBeNull()

    expect(
      isPersistedSessionExpired(
        persisted!.lastActivityAt,
        0,
        persisted!.lastActivityAt + 24 * 60 * 60_000,
      ),
    ).toBe(false)

    // Explicit logout / lock clears IndexedDB.
    vaultKeyStore.clearKey()
    await Promise.resolve()
    expect(await vaultKeyStore.restore()).toBe(false)
  })
})
