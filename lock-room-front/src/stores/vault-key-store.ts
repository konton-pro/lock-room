import { loadAutoLockMinutes } from '@/lib/auto-lock'
import { fromBase64, toBase64 } from '@/lib/crypto/encoding'
import { importRawKey } from '@/lib/crypto/keys'
import {
  attemptPinUnlock,
  clearPinUnlockRecord,
  encryptVaultKeyWithPin,
  hasPinUnlockRecord,
  isValidPin,
  savePinUnlockRecord,
} from '@/lib/pin-unlock'
import {
  clearPersistedVaultSession,
  loadPersistedVaultSession,
  savePersistedVaultSession,
} from '@/lib/vault-key-persistence'
import type { WrappedKeyEnvelope } from '@/lib/vault-key-persistence'
import { authStore } from './auth-store'

export const VERSION_STORAGE = 'lock-room:vault-version'
export const LOCK_BROADCAST_STORAGE = 'lock-room:session-locked'
const TOUCH_THROTTLE_MS = 10_000
const WRAP_AAD = new TextEncoder().encode('lock-room:session-wrap:v1')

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
let sessionWrapKey: CryptoKey | null = null
let sessionWrappedKey: WrappedKeyEnvelope | null = null
let pinEnabledCached = false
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

async function createSessionWrap(vaultKeyHex: string): Promise<{
  wrapKey: CryptoKey
  wrappedKey: WrappedKeyEnvelope
}> {
  const wrapKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plaintext = new TextEncoder().encode(vaultKeyHex)
  try {
    const sealed = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: WRAP_AAD },
      wrapKey,
      plaintext,
    )
    return {
      wrapKey,
      wrappedKey: {
        ciphertext: toBase64(sealed),
        iv: toBase64(iv.buffer),
      },
    }
  } finally {
    plaintext.fill(0)
  }
}

async function unwrapSessionVaultKey(): Promise<string> {
  if (!sessionWrapKey || !sessionWrappedKey) {
    throw new Error('Vault session wrap is unavailable')
  }
  const opened = new Uint8Array(
    await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: fromBase64(sessionWrappedKey.iv),
        additionalData: WRAP_AAD,
      },
      sessionWrapKey,
      fromBase64(sessionWrappedKey.ciphertext),
    ),
  )
  try {
    return new TextDecoder().decode(opened)
  } finally {
    opened.fill(0)
  }
}

const persistCurrent = async (
  lastActivityAt: number,
  name: string | null = authStore.getName(),
) => {
  if (!current.key) return
  if (await hasPinUnlockRecord()) {
    await clearPersistedVaultSession()
    return
  }
  lastPersistedTouchAt = lastActivityAt
  await savePersistedVaultSession({
    key: current.key,
    wrapKey: sessionWrapKey,
    wrappedKey: sessionWrappedKey,
    version: current.version,
    accountId: current.accountId,
    authVersion: current.authVersion,
    name,
    lastActivityAt,
  })
}

export type PinChangeResult =
  | { status: 'updated' }
  | { status: 'invalid'; remainingAttempts: number }
  | { status: 'exhausted' }
  | { status: 'missing' }

export type PinUnlockStoreResult =
  | { status: 'unlocked' }
  | { status: 'invalid'; remainingAttempts: number }
  | { status: 'exhausted' }
  | { status: 'missing' }

export const vaultKeyStore = {
  getKey: (): CryptoKey | null => current.key,
  requireKey: (): CryptoKey => {
    if (!current.key) throw new Error('Vault is locked')
    return current.key
  },
  getVersion: (): string | null => current.version,
  getAccountId: (): string | null => current.accountId,
  getAuthVersion: (): 1 | 2 => current.authVersion,
  hasPinEnabled: (): boolean => pinEnabledCached,
  refreshPinStatus: async (): Promise<boolean> => {
    const enabled = await hasPinUnlockRecord()
    if (enabled !== pinEnabledCached) {
      pinEnabledCached = enabled
      notify()
    }
    return enabled
  },
  canConfigurePin: (): boolean =>
    current.key !== null &&
    sessionWrapKey !== null &&
    sessionWrappedKey !== null,
  unlock: async (
    vaultKeyHex: string,
    session: Omit<VaultSession, 'key'> & { name?: string | null },
  ): Promise<void> => {
    const [key, wrapped] = await Promise.all([
      importRawKey(vaultKeyHex),
      createSessionWrap(vaultKeyHex),
    ])
    const { name, ...rest } = session
    current = { ...rest, key }
    sessionWrapKey = wrapped.wrapKey
    sessionWrappedKey = wrapped.wrappedKey
    const hasPin = await hasPinUnlockRecord()
    pinEnabledCached = hasPin
    if (name) authStore.setName(name)
    notify()
    if (hasPin) {
      await clearPersistedVaultSession()
    } else {
      await persistCurrent(Date.now(), name ?? authStore.getName())
    }
  },
  restore: async (now = Date.now()): Promise<boolean> => {
    if (current.key) return true
    if (await hasPinUnlockRecord()) {
      await clearPersistedVaultSession()
      return false
    }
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
    sessionWrapKey = restored.wrapKey ?? null
    sessionWrappedKey = restored.wrappedKey ?? null
    if (restored.name) authStore.setName(restored.name)
    notify()
    await persistCurrent(now, restored.name ?? authStore.getName())
    return true
  },
  enablePin: async (pin: string): Promise<void> => {
    if (!isValidPin(pin)) throw new Error('Invalid PIN format')
    const vaultKeyHex = await unwrapSessionVaultKey()
    const encrypted = await encryptVaultKeyWithPin(vaultKeyHex, pin)
    await savePinUnlockRecord({
      v: 1,
      ...encrypted,
      version: current.version,
      accountId: current.accountId,
      authVersion: current.authVersion,
      name: authStore.getName(),
      failedAttempts: 0,
    })
    await clearPersistedVaultSession()
    pinEnabledCached = true
    notify()
  },
  changePin: async (
    currentPin: string,
    newPin: string,
  ): Promise<PinChangeResult> => {
    if (!isValidPin(newPin)) throw new Error('Invalid PIN format')
    const result = await attemptPinUnlock(currentPin)
    if (result.status !== 'unlocked') {
      return result
    }
    const encrypted = await encryptVaultKeyWithPin(result.vaultKeyHex, newPin)
    await savePinUnlockRecord({
      v: 1,
      ...encrypted,
      version: current.version ?? result.record.version,
      accountId: current.accountId ?? result.record.accountId,
      authVersion: current.authVersion,
      name: authStore.getName() ?? result.record.name,
      failedAttempts: 0,
    })
    await clearPersistedVaultSession()
    pinEnabledCached = true
    notify()
    return { status: 'updated' }
  },
  disablePin: async (): Promise<void> => {
    await clearPinUnlockRecord()
    pinEnabledCached = false
    await persistCurrent(Date.now())
    notify()
  },
  unlockWithPin: async (pin: string): Promise<PinUnlockStoreResult> => {
    const result = await attemptPinUnlock(pin)
    if (result.status !== 'unlocked') {
      if (result.status === 'exhausted' || result.status === 'missing') {
        pinEnabledCached = false
        notify()
      }
      return result
    }
    pinEnabledCached = true
    await vaultKeyStore.unlock(result.vaultKeyHex, {
      version: result.record.version,
      accountId: result.record.accountId,
      authVersion: result.record.authVersion,
      name: result.record.name,
    })
    return { status: 'unlocked' }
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
    pinEnabledCached = false
    void clearPinUnlockRecord()
    notify()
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
  /** `memoryOnly` leaves what this browser saved, which every tab shares. */
  clearKey: (options?: { keepPin?: boolean; memoryOnly?: boolean }): void => {
    lastPersistedTouchAt = 0
    sessionWrapKey = null
    sessionWrappedKey = null
    if (!options?.memoryOnly) {
      void clearPersistedVaultSession()
      if (!options?.keepPin) {
        pinEnabledCached = false
        void clearPinUnlockRecord()
      }
    }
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
