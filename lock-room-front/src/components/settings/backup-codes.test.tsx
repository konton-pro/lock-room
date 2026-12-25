// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLIPBOARD_CLEAR_DELAY_MS,
  cancelScheduledClipboardClear,
} from '@/lib/clipboard-clear'
import { BackupCodes } from './backup-codes'

describe('BackupCodes', () => {
  let clipboard = ''
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('navigator', {
      clipboard: {
        writeText: (text: string) => {
          clipboard = text
          return Promise.resolve()
        },
        readText: () => Promise.resolve(clipboard),
      },
    })
  })
  afterEach(() => {
    cleanup()
    cancelScheduledClipboardClear()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('copies the codes, says when they are cleared and clears them', async () => {
    render(
      <BackupCodes codes={['AAAAA-22222', 'BBBBB-33333']} onDone={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Copy codes' }))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(clipboard).toBe('AAAAA-22222\nBBBBB-33333')
    expect(screen.getByText(/clears in 20 seconds/)).toBeTruthy()

    await act(() => vi.advanceTimersByTimeAsync(CLIPBOARD_CLEAR_DELAY_MS))
    expect(clipboard).toBe('')
    expect(screen.queryByText(/clears in 20 seconds/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy codes' })).toBeTruthy()
  })
})
