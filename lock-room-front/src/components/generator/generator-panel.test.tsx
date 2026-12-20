// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import { GeneratorPanel } from './generator-panel'

const output = () => screen.getByLabelText('Generated password').textContent ?? ''

// Node's experimental localStorage is unavailable in jsdom without a file.
const storage = new Map<string, string>()

beforeEach(() => {
  storage.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  })
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: globalThis.localStorage,
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('GeneratorPanel', () => {
  it('shows a ready-to-copy password as soon as it opens', () => {
    render(<GeneratorPanel />)

    expect(output()).toHaveLength(20)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save as entry' })).toBeNull()
  })

  it('regenerates live when the length or character types change', () => {
    render(<GeneratorPanel />)
    const first = output()

    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } })
    expect(output()).toHaveLength(40)

    for (const name of ['a-z', 'A-Z', '!@#'])
      fireEvent.click(screen.getByRole('checkbox', { name }))
    expect(output()).toMatch(/^[0-9]{40}$/)
    expect(
      screen.getByRole<HTMLInputElement>('checkbox', { name: '0-9' }).disabled,
    ).toBe(true)

    fireEvent.click(
      screen.getByRole('button', { name: 'Generate another password' }),
    )
    expect(output()).toHaveLength(40)
    expect(output()).not.toBe(first)
  })

  it('remembers the settings, never the password', () => {
    const { unmount } = render(<GeneratorPanel />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '33' } })
    const password = output()
    unmount()

    const stored = window.localStorage.getItem('lock-room:generator') ?? ''
    expect(JSON.parse(stored).length).toBe(33)
    expect(stored).not.toContain(password)

    render(<GeneratorPanel />)
    expect(output()).toHaveLength(33)
  })

  it('copies the password and confirms inside the button', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    render(<GeneratorPanel />)
    const password = output()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    })

    expect(writeText).toHaveBeenCalledWith(password)
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
    await act(async () => {
      vi.advanceTimersByTime(1600)
    })
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })

  it('hands the current password to the secondary action', () => {
    const onUse = vi.fn()
    render(<GeneratorPanel onUse={onUse} useLabel="Save as entry" />)
    const password = output()

    fireEvent.click(screen.getByRole('button', { name: 'Save as entry' }))

    expect(onUse).toHaveBeenCalledWith(password)
  })

  it('compact mode previews the password and applies it on demand', () => {
    const onUse = vi.fn()
    render(<GeneratorPanel compact onUse={onUse} useLabel="Use password" />)

    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Use password' }))
    expect(onUse).toHaveBeenCalledWith(output())
  })
})
