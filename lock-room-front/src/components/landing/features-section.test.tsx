// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FeaturesSection } from './features-section'

let visible: (value: boolean) => void
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(
        report: (entries: Partial<IntersectionObserverEntry>[]) => void,
      ) {
        visible = (value) => act(() => report([{ isIntersecting: value }]))
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('Feature icons', () => {
  it('animates each illustration in turn without changing the character grid', () => {
    const { container } = render(<FeaturesSection />)
    const icons = () =>
      Array.from(container.querySelectorAll('pre'), (p) => p.textContent)
    const initial = icons()
    expect(initial).toHaveLength(3)
    visible(true)
    advance(900)
    for (let active = 0; active < 3; active++) {
      if (active) advance(2400)
      const frame = icons()
      expect(frame.map((value, index) => value !== initial[index])).toEqual(
        initial.map((_, index) => index === active),
      )
      const rows = frame[active].split('\n')
      expect(rows).toHaveLength(23)
      expect(rows.every((row) => row.length === 69)).toBe(true)
    }
    advance(1500)
    expect(icons()).toEqual(initial)
  })

  it('starts on even with reduced motion and stays paused after scrolling away and back', () => {
    render(<FeaturesSection />)
    expect(vi.getTimerCount()).toBe(0)
    visible(true)
    expect(vi.getTimerCount()).toBe(1)
    fireEvent.click(
      screen.getByRole('button', { name: 'Pause feature icon animation' }),
    )
    expect(vi.getTimerCount()).toBe(0)
    visible(false)
    visible(true)
    expect(vi.getTimerCount()).toBe(0)
    fireEvent.click(
      screen.getByRole('button', { name: 'Play feature icon animation' }),
    )
    expect(vi.getTimerCount()).toBe(1)
    visible(false)
    expect(vi.getTimerCount()).toBe(0)
  })
})
