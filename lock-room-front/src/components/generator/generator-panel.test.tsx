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
    vi.stubGlobal('navigator', { clipboard: { writeText } })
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

describe('Public generator', () => {
  it('keeps the length field, slider and password in sync at both limits', () => {
    render(<GeneratorPanel standalone />)
    const field = screen.getByRole<HTMLInputElement>('spinbutton', {
      name: 'Password length',
    })
    const slider = screen.getByRole<HTMLInputElement>('slider', {
      name: 'Length',
    })
    const decrease = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Decrease length',
    })
    const increase = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Increase length',
    })

    fireEvent.change(field, { target: { value: '2' } })
    fireEvent.blur(field)
    expect(output()).toHaveLength(8)
    expect(slider.value).toBe('8')
    expect(decrease.disabled).toBe(true)
    fireEvent.click(increase)
    expect(field.value).toBe('9')
    expect(output()).toHaveLength(9)

    fireEvent.change(field, { target: { value: '999' } })
    fireEvent.blur(field)
    expect(output()).toHaveLength(128)
    expect(slider.value).toBe('128')
    expect(increase.disabled).toBe(true)
    fireEvent.click(decrease)
    expect(output()).toHaveLength(127)

    fireEvent.change(slider, { target: { value: '24' } })
    expect(field.value).toBe('24')
    expect(output()).toHaveLength(24)
  })

  it('discards an incomplete edit without regenerating', () => {
    render(<GeneratorPanel standalone />)
    const field = screen.getByRole<HTMLInputElement>('spinbutton')
    const password = output()
    fireEvent.change(field, { target: { value: '' } })
    fireEvent.blur(field)
    expect(field.value).toBe('20')
    fireEvent.change(field, { target: { value: '90' } })
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(field.value).toBe('20')
    expect(output()).toBe(password)
  })

  it('updates the meter and keeps the last character type selected', () => {
    const { container } = render(<GeneratorPanel standalone />)
    expect(container.querySelectorAll('.bars i')).toHaveLength(12)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '8' } })
    for (const name of [/Lowercase/, /Uppercase/, /Symbols/]) {
      fireEvent.click(screen.getByRole('checkbox', { name }))
    }
    expect(output()).toMatch(/^[0-9]{8}$/)
    expect(screen.getByLabelText(/Strength Weak/)).toBeTruthy()
    expect(container.querySelectorAll('[data-lit="true"]')).toHaveLength(3)
    expect(
      screen.getByRole<HTMLInputElement>('checkbox', { name: /Numbers/ })
        .disabled,
    ).toBe(true)
  })

  it('offers manual copying when clipboard access fails, then recovers', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('Denied'))
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    render(<GeneratorPanel standalone />)
    const copy = screen.getByRole('button', { name: 'Copy' })
    await act(async () => {
      fireEvent.click(copy)
    })
    expect(screen.getByText(/Could not copy/)).toBeTruthy()
    await act(async () => {
      fireEvent.click(copy)
    })
    expect(screen.queryByText(/Could not copy/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
    expect(writeText).toHaveBeenLastCalledWith(output())
  })

  it('ignores a late copy confirmation after regeneration', async () => {
    let finish!: () => void
    const pending = new Promise<void>((resolve) => {
      finish = resolve
    })
    vi.stubGlobal('navigator', { clipboard: { writeText: () => pending } })
    render(<GeneratorPanel standalone />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Generate another password' }),
    )
    await act(async () => {
      finish()
      await pending
    })
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })
})
