import type { QueryClient } from '@tanstack/react-query'
import ky, { HTTPError } from 'ky'
import { env } from '@/env'
import { getContext } from '@/integrations/tanstack-query/root-provider'
import { clearCopiedClipboardNow } from '@/lib/clipboard-clear'
import { hasPinUnlockRecord } from '@/lib/pin-unlock'
import { authStore } from '@/stores/auth-store'
import {
  LOCK_BROADCAST_STORAGE,
  VERSION_STORAGE,
  vaultKeyStore,
} from '@/stores/vault-key-store'
import type { RecoveryStatusResponse } from '@/types/recovery'

export const clearClientSessionState = (options?: {
  broadcast?: boolean
  memoryOnly?: boolean
}): void => {
  authStore.clearSessionState()
  vaultKeyStore.clearKey({ memoryOnly: options?.memoryOnly })
  if (options?.broadcast !== false) {
    vaultKeyStore.broadcastLock()
  }
  void clearCopiedClipboardNow()

  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.clear()
    } catch {
      // Ignore storage errors in restricted contexts.
    }
    getContext().queryClient.clear()
  }
}

export const lockClientVault = (options?: { broadcast?: boolean }): void => {
  vaultKeyStore.clearKey({ keepPin: true })
  if (options?.broadcast !== false) {
    vaultKeyStore.broadcastLock()
  }
  void clearCopiedClipboardNow()

  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.clear()
    } catch {
      // Ignore storage errors in restricted contexts.
    }
    getContext().queryClient.clear()
  }
}

const redirectTo = (path: '/login' | '/unlock'): void => {
  if (typeof window === 'undefined') return
  if (window.location.pathname === path) return
  window.location.replace(path)
}

export const redirectToLogin = (): void => redirectTo('/login')

export const handleUnauthorizedSession = (): void => {
  clearClientSessionState()
  redirectToLogin()
}

/** Reacts to a password change or a lock in another tab. */
export const followOtherTabs = (
  event: Pick<StorageEvent, 'key' | 'newValue'>,
): void => {
  if (!event.newValue || !vaultKeyStore.getKey()) return
  if (event.key === VERSION_STORAGE) {
    if (vaultKeyStore.getVersion() === event.newValue) return
    // Only this tab has the old key. The one that changed the password stays
    // open, and the login page reopens the vault from the session it saved.
    clearClientSessionState({ broadcast: false, memoryOnly: true })
    redirectToLogin()
  } else if (event.key === LOCK_BROADCAST_STORAGE) {
    // The PIN belongs to every tab. The one that locked removes it if needed.
    lockClientVault({ broadcast: false })
    // Goes on to the login page when there is no PIN.
    redirectTo('/unlock')
  }
}

export const isUnauthorizedError = (error: unknown): error is HTTPError =>
  error instanceof HTTPError && error.response.status === 401

export const hasActiveSession = async (
  queryClient: QueryClient,
): Promise<boolean> => {
  const baseUrl = env.VITE_API_URL ?? 'http://localhost:3001'
  const sessionCheckQuery = {
    queryKey: ['recovery', 'status'] as const,
    queryFn: () =>
      ky
        .get('recovery/status', { prefixUrl: baseUrl, credentials: 'include' })
        .json<RecoveryStatusResponse>(),
  }

  try {
    await queryClient.ensureQueryData(sessionCheckQuery)
    return true
  } catch (error) {
    if (isUnauthorizedError(error)) {
      clearClientSessionState()
      return false
    }

    return false
  }
}

export const hasUnlockedSession = async (
  queryClient: QueryClient,
): Promise<boolean> => {
  if (typeof window === 'undefined') return false
  if (!vaultKeyStore.getKey()) {
    const restored = await vaultKeyStore.restore()
    if (!restored) return false
  }
  return hasActiveSession(queryClient)
}

export const hasPinUnlockSession = async (
  queryClient: QueryClient,
): Promise<boolean> => {
  if (typeof window === 'undefined') return false
  if (!(await hasPinUnlockRecord())) return false
  return hasActiveSession(queryClient)
}

export const getLockedRedirectTarget = async (
  queryClient: QueryClient,
): Promise<'/unlock' | '/login'> =>
  (await hasPinUnlockSession(queryClient)) ? '/unlock' : '/login'
