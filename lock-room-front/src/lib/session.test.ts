// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey } from './crypto/keys'
import { followOtherTabs } from './session'
import {
  LOCK_BROADCAST_STORAGE,
  VERSION_STORAGE,
  vaultKeyStore,
} from '@/stores/vault-key-store'

const saved = vi.hoisted(() => ({ clearSession: vi.fn(), clearPin: vi.fn() }))
const clearCache = vi.hoisted(() => vi.fn())

vi.mock('@/lib/vault-key-persistence', () => ({
  clearPersistedVaultSession: saved.clearSession,
  loadPersistedVaultSession: vi.fn(async () => null),
  savePersistedVaultSession: vi.fn(async () => undefined),
}))
vi.mock('@/lib/pin-unlock', async (original) => ({
  ...(await original<object>()),
  clearPinUnlockRecord: saved.clearPin,
  hasPinUnlockRecord: vi.fn(async () => false),
}))
vi.mock('@/integrations/tanstack-query/root-provider', () => ({
  getContext: () => ({ queryClient: { clear: clearCache } }),
}))

describe('followOtherTabs', () => {
  const values = new Map<string, string>()

  beforeEach(async () => {
    values.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    })
    // Already there, so nothing navigates, which jsdom cannot do.
    window.history.replaceState(null, '', '/login')
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: 'old',
      accountId: 'account',
      authVersion: 2,
    })
    vi.clearAllMocks()
  })

  it('locks only this tab after a password change in another one', () => {
    followOtherTabs({ key: VERSION_STORAGE, newValue: 'new' })

    expect(vaultKeyStore.getKey()).toBeNull()
    expect(clearCache).toHaveBeenCalledOnce()
    // A notice here would lock the tab that changed the password.
    expect(values.has(LOCK_BROADCAST_STORAGE)).toBe(false)
    // It has just saved its new session, which every tab shares.
    expect(saved.clearSession).not.toHaveBeenCalled()
    expect(saved.clearPin).not.toHaveBeenCalled()
  })

  it('stays open when it already has the new version', () => {
    followOtherTabs({ key: VERSION_STORAGE, newValue: 'old' })

    expect(vaultKeyStore.getKey()).not.toBeNull()
  })

  it('locks with the other tabs and keeps the PIN', () => {
    window.history.replaceState(null, '', '/unlock')
    followOtherTabs({ key: LOCK_BROADCAST_STORAGE, newValue: '1' })

    expect(vaultKeyStore.getKey()).toBeNull()
    expect(saved.clearSession).toHaveBeenCalled()
    expect(saved.clearPin).not.toHaveBeenCalled()
    expect(values.has(LOCK_BROADCAST_STORAGE)).toBe(false)
  })
})
