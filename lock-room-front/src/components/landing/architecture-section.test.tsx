// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ArchitectureSection } from './architecture-section'

let reportVisibility: (visible: boolean) => void
const preference = {
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}
beforeEach(() => {
  preference.matches = false
  vi.stubGlobal('matchMedia', () => preference)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(
        report: (entries: Partial<IntersectionObserverEntry>[]) => void,
      ) {
        reportVisibility = (visible) =>
          act(() => report([{ isIntersecting: visible }]))
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('How it works', () => {
  it('keeps motion opt-in with reduced motion and stops it outside the viewport', () => {
    preference.matches = true
    render(<ArchitectureSection />)
    const section = screen.getByRole('region')
    reportVisibility(true)
    expect(section.dataset.motion).toBe('false')
    fireEvent.click(
      screen.getByRole('button', { name: 'Play diagram animation' }),
    )
    expect(section.dataset.motion).toBe('true')
    reportVisibility(false)
    expect(section.dataset.motion).toBe('false')
    reportVisibility(true)
    expect(section.dataset.motion).toBe('true')
    fireEvent.click(
      screen.getByRole('button', { name: 'Pause diagram animation' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Encrypt' }))
    expect(section.dataset.motion).toBe('false')
    expect(screen.getByRole('button', { name: 'Store' })).toBeTruthy()
  })

  it('walks a sample entry through both layers and back', () => {
    render(<ArchitectureSection />)
    const readout = () => screen.getByRole('code').textContent
    const next = (name: string) =>
      fireEvent.click(screen.getByRole('button', { name }))
    const initial = readout()
    expect(initial).toBe('maple-river-42')
    next('Encrypt')
    const encrypted = readout()
    expect(encrypted).not.toBe(initial)
    next('Store')
    expect(readout()).not.toBe(encrypted)
    expect(readout()).not.toBe(initial)
    next('Open')
    expect(readout()).toBe(initial)
    next('Replay')
    expect(
      screen.getByRole('button', { expanded: true }).textContent,
    ).toContain('Unlock your vault')
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('keeps the diagram and the selected explanation in sync when jumping between steps', () => {
    const { container } = render(<ArchitectureSection />)
    for (const [title, label] of [
      ['Add a second layer', 'Server'],
      ['Encrypt on your device', 'Browser'],
      ['Open it again', 'Your entry'],
    ]) {
      const step = screen.getByRole('button', { name: title })
      fireEvent.click(step)
      expect(screen.getByRole('button', { expanded: true })).toBe(step)
      const panel = document.getElementById(step.getAttribute('aria-controls')!)
      expect(panel?.hidden).toBe(false)
      expect(
        container.querySelector('.lit .layer-caption')?.textContent,
      ).toContain(label)
    }
  })
})
