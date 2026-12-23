// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLIPBOARD_CLEAR_DELAY_MS,
  cancelScheduledClipboardClear,
  clearCopiedClipboardNow,
  copySecretToClipboard,
} from './clipboard-clear'

describe('clipboard auto-clear', () => {
  let clipboardContent = ''
  let writeText: ReturnType<typeof vi.fn>
  let readText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    clipboardContent = ''
    writeText = vi.fn(async (text: string) => {
      clipboardContent = text
    })
    readText = vi.fn(async () => clipboardContent)
    vi.stubGlobal('navigator', {
      clipboard: { writeText, readText },
    })
  })

  afterEach(() => {
    cancelScheduledClipboardClear()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('clears the clipboard after 20 seconds when it still contains the copied secret', async () => {
    await copySecretToClipboard('top-secret-123')
    expect(clipboardContent).toBe('top-secret-123')

    await vi.advanceTimersByTimeAsync(CLIPBOARD_CLEAR_DELAY_MS - 1)
    expect(clipboardContent).toBe('top-secret-123')
    expect(writeText).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(readText).toHaveBeenCalledTimes(1)
    expect(clipboardContent).toBe('')
    expect(writeText).toHaveBeenLastCalledWith('')
  })

  it('does not clear the clipboard if the user copied something else meanwhile', async () => {
    await copySecretToClipboard('top-secret-123')
    clipboardContent = 'copied-from-another-app'

    await vi.advanceTimersByTimeAsync(CLIPBOARD_CLEAR_DELAY_MS)
    expect(readText).toHaveBeenCalledTimes(1)
    expect(clipboardContent).toBe('copied-from-another-app')
    expect(writeText).toHaveBeenCalledTimes(1)
  })

  it('restarts the 20s timer when a newer secret is copied', async () => {
    await copySecretToClipboard('first-secret')
    await vi.advanceTimersByTimeAsync(15_000)

    await copySecretToClipboard('second-secret')
    await vi.advanceTimersByTimeAsync(10_000)
    // 25s since first copy, only 10s since second copy -> must still remain.
    expect(clipboardContent).toBe('second-secret')

    await vi.advanceTimersByTimeAsync(10_000)
    expect(clipboardContent).toBe('')
  })

  it('never overwrites the clipboard when readText is blocked or unavailable', async () => {
    readText.mockRejectedValue(new Error('Permission denied'))
    await copySecretToClipboard('secret-abc')

    await vi.advanceTimersByTimeAsync(CLIPBOARD_CLEAR_DELAY_MS)
    expect(clipboardContent).toBe('secret-abc')
    expect(writeText).toHaveBeenCalledTimes(1)
  })

  it('supports immediate guarded clearing on lock/logout', async () => {
    await copySecretToClipboard('session-secret')
    expect(await clearCopiedClipboardNow()).toBe(true)
    expect(clipboardContent).toBe('')

    await copySecretToClipboard('another-secret')
    clipboardContent = 'external-value'
    expect(await clearCopiedClipboardNow()).toBe(false)
    expect(clipboardContent).toBe('external-value')
  })
})
