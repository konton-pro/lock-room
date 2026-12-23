import { loadAutoLockMinutes } from '@/lib/auto-lock'
import { importRawKey } from '@/lib/crypto/keys'
import {
  clearPersistedVaultSession,
  loadPersistedVaultSession,
  savePersistedVaultSession,
} from '@/lib/vault-key-persistence'
import { authStore } from './auth-store'

const VERSION_STORAGE = 'lock-room:vault-version'
export const LOCK_BROADCAST_STORAGE = 'lock-room:session-locked'
const TOUCH_THROTTLE_MS = 10_000

type VaultSession = {
  key: CryptoKey | null
  version: string | null
  accountId: string | null
  authVersion: 1 | 2
}

const empty: VaultSession = {
  key: null,
  version: null,
  accountId: null,
  authVersion: 2,
}

let current: VaultSession = { ...empty }
let lastPersistedTouchAt = 0
let listeners: Array<() => void> = []

const notify = () => listeners.forEach((fn) => fn())

const readStoredVersion = (): string | null => {
  try {
    return localStorage.getItem(VERSION_STORAGE)
  } catch {
    return null
  }
}

const persistCurrent = (
  lastActivityAt: number,
  name: string | null = authStore.getName(),
) => {
  if (!current.key) return Promise.resolve()
  lastPersistedTouchAt = lastActivityAt
  return savePersistedVaultSession({
    key: current.key,
    version: current.version,
    accountId: current.accountId,
    authVersion: current.authVersion,
    name,
    lastActivityAt,
  })
}

export const vaultKeyStore = {
  getKey: (): CryptoKey | null => current.key,
  requireKey: (): CryptoKey => {
    if (!current.key) throw new Error('Vault is locked')
    return current.key
  },
  getVersion: (): string | null => current.version,
  getAccountId: (): string | null => current.accountId,
  getAuthVersion: (): 1 | 2 => current.authVersion,
  unlock: async (
    vaultKeyHex: string,
    session: Omit<VaultSession, 'key'> & { name?: string | null },
  ): Promise<void> => {
    const key = await importRawKey(vaultKeyHex)
    const { name, ...rest } = session
    current = { ...rest, key }
    if (name) authStore.setName(name)
    notify()
    await persistCurrent(Date.now(), name ?? authStore.getName())
  },
  restore: async (now = Date.now()): Promise<boolean> => {
    if (current.key) return true
    const restored = await loadPersistedVaultSession(loadAutoLockMinutes(), now)
    if (!restored) return false

    const storedVersion = readStoredVersion()
    if (
      storedVersion &&
      restored.version &&
      storedVersion !== restored.version
    ) {
      await clearPersistedVaultSession()
      return false
    }

    current = {
      key: restored.key,
      version: restored.version,
      accountId: restored.accountId,
      authVersion: restored.authVersion,
    }
    if (restored.name) authStore.setName(restored.name)
    notify()
    await persistCurrent(now, restored.name ?? authStore.getName())
    return true
  },
  touchActivity: (now = Date.now(), force = false): void => {
    if (!current.key) return
    if (!force && now - lastPersistedTouchAt < TOUCH_THROTTLE_MS) return
    void persistCurrent(now)
  },
  setVersion: (version: string | null): void => {
    current = { ...current, version }
    notify()
    void persistCurrent(Date.now())
  },
  markUpgraded: (accountId: string): void => {
    current = { ...current, accountId, authVersion: 2 }
    notify()
    void persistCurrent(Date.now())
  },
  notifyRotation: (version: string): void => {
    try {
      localStorage.setItem(VERSION_STORAGE, version)
    } catch {
      return
    }
  },
  broadcastLock: (): void => {
    try {
      localStorage.setItem(LOCK_BROADCAST_STORAGE, String(Date.now()))
    } catch {
      return
    }
  },
  clearKey: (): void => {
    lastPersistedTouchAt = 0
    void clearPersistedVaultSession()
    if (
      current.key === null &&
      current.version === null &&
      current.accountId === null &&
      current.authVersion === 2
    ) {
      return
    }
    current = { ...empty }
    notify()
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners = [...listeners, listener]
    return () => {
      listeners = listeners.filter((fn) => fn !== listener)
    }
  },
}
