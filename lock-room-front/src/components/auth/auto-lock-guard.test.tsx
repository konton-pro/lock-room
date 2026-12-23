// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AutoLockGuard } from './auto-lock-guard'
import {
  DEFAULT_AUTO_LOCK_MINUTES,
  resetAutoLockMinutes,
  saveAutoLockMinutes,
} from '@/lib/auto-lock'
import {
  cancelScheduledClipboardClear,
  copySecretToClipboard,
} from '@/lib/clipboard-clear'
import { generateRandomKey } from '@/lib/crypto/keys'
import { vaultKeyStore } from '@/stores/vault-key-store'

const navigateMock = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}))

describe('AutoLockGuard', () => {
  beforeEach(async () => {
    vi.useFakeTimers()
    navigateMock.mockReset()
    resetAutoLockMinutes()
    saveAutoLockMinutes(DEFAULT_AUTO_LOCK_MINUTES)
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: null,
      accountId: 'acc-1',
      authVersion: 2,
    })
  })

  afterEach(() => {
    cleanup()
    cancelScheduledClipboardClear()
    vaultKeyStore.clearKey()
    resetAutoLockMinutes()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('warns before locking and locks after 15 minutes of inactivity, clearing key, sessionStorage and copied clipboard', async () => {
    let clipboardContent = ''
    vi.stubGlobal('navigator', {
      clipboard: {
        writeText: vi.fn(async (text: string) => {
          clipboardContent = text
        }),
        readText: vi.fn(async () => clipboardContent),
      },
    })
    const clearSessionStorage = vi.fn()
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: { clear: clearSessionStorage },
    })
    await copySecretToClipboard('vault-secret', 60 * 60_000)

    render(<AutoLockGuard />)

    // Before warning threshold (14 min - 1s): no warning yet.
    act(() => {
      vi.advanceTimersByTime(14 * 60_000 - 1_000)
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(vaultKeyStore.getKey()).not.toBeNull()

    // At 14 min: warning appears with 60 seconds countdown.
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(screen.getByRole('alert').textContent).toContain('60 seconds')

    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(screen.getByRole('alert').textContent).toContain('55 seconds')

    // At 15 min: vault locks, sessionStorage & key & clipboard clear, redirects to /login.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(55_000)
    })
    expect(vaultKeyStore.getKey()).toBeNull()
    expect(clearSessionStorage).toHaveBeenCalledTimes(1)
    expect(clipboardContent).toBe('')
    expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true })
  })

  it('resets inactivity on mouse, keyboard and tab focus events', () => {
    saveAutoLockMinutes(5)
    render(<AutoLockGuard />)

    // Advance 3m30s, then move mouse -> resets 5m timer.
    act(() => {
      vi.advanceTimersByTime(3.5 * 60_000)
      window.dispatchEvent(new MouseEvent('mousemove'))
    })

    // Advance 3m30s (total 7m, but 3m30s since mouse) -> still unlocked, no warning.
    act(() => {
      vi.advanceTimersByTime(3.5 * 60_000)
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(vaultKeyStore.getKey()).not.toBeNull()

    // Keyboard input resets timer.
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
      vi.advanceTimersByTime(3.5 * 60_000)
    })
    expect(screen.queryByRole('alert')).toBeNull()

    // Tab focus resets timer.
    act(() => {
      window.dispatchEvent(new Event('focus'))
      vi.advanceTimersByTime(3.5 * 60_000)
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(vaultKeyStore.getKey()).not.toBeNull()

    // After another 1.5m without activity (5m since last focus), locks.
    act(() => {
      vi.advanceTimersByTime(1.5 * 60_000)
    })
    expect(vaultKeyStore.getKey()).toBeNull()
    expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true })
  })

  it('allows staying unlocked or locking immediately from the warning banner', () => {
    saveAutoLockMinutes(5)
    render(<AutoLockGuard />)

    // Warning appears at 4 minutes.
    act(() => {
      vi.advanceTimersByTime(4 * 60_000)
    })
    expect(screen.getByRole('alert')).toBeTruthy()

    // Click "Stay unlocked" -> dismisses warning and resets full 5-minute window.
    fireEvent.click(screen.getByRole('button', { name: 'Stay unlocked' }))
    expect(screen.queryByRole('alert')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(3 * 60_000)
    })
    expect(vaultKeyStore.getKey()).not.toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()

    // Warning reappears at 4 minutes, then "Lock now" locks immediately.
    act(() => {
      vi.advanceTimersByTime(1 * 60_000)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lock now' }))
    expect(vaultKeyStore.getKey()).toBeNull()
    expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true })
  })

  it('disables auto-lock when timeout is set to Never (0)', () => {
    saveAutoLockMinutes(0)
    render(<AutoLockGuard />)

    act(() => {
      vi.advanceTimersByTime(120 * 60_000)
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(vaultKeyStore.getKey()).not.toBeNull()
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it('locks immediately on returning to the tab if elapsed time already passed the timeout', () => {
    saveAutoLockMinutes(5)
    render(<AutoLockGuard />)

    // Simulate system time advancing while tab was hidden/suspended.
    const now = Date.now()
    vi.setSystemTime(now + 6 * 60_000)
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(vaultKeyStore.getKey()).toBeNull()
    expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true })
  })
})
