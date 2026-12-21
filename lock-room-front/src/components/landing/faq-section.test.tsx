// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { animateVault } from './vault-motion'
import { FaqSection } from './faq-section'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

vi.mock('./vault-motion', () => ({
  animateVault: vi.fn(() => ({ setPaused: vi.fn(), destroy: vi.fn() })),
}))

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

afterEach(() => {
  cleanup()
  sessionStorage.removeItem('lock-room.motion')
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Landing FAQ', () => {
  it('starts the 3D question automatically even with reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { container, unmount } = render(<FaqSection />)
    expect(animateVault).toHaveBeenCalledWith(
      container.querySelector('.faq-art'),
      'question',
    )
    const scene = vi.mocked(animateVault).mock.results[0].value
    expect(scene.setPaused).toHaveBeenLastCalledWith(false)
    fireEvent.click(screen.getByRole('button', { name: 'Pause 3D animation' }))
    expect(scene.setPaused).toHaveBeenLastCalledWith(true)
    unmount()
    expect(scene.destroy).toHaveBeenCalledOnce()
  })
  it('restores a manual pause in this session and allows playback again', () => {
    sessionStorage.setItem('lock-room.motion', 'off')
    render(<FaqSection />)
    const scene = vi.mocked(animateVault).mock.results[0].value
    expect(scene.setPaused).toHaveBeenLastCalledWith(true)
    fireEvent.click(screen.getByRole('button', { name: 'Play 3D animation' }))
    expect(scene.setPaused).toHaveBeenLastCalledWith(false)
    expect(sessionStorage.getItem('lock-room.motion')).toBe('on')
  })
  it('opens recovery first and allows comparing answers', () => {
    render(<FaqSection />)
    const faq = screen.getByRole('region', { name: 'Before you lock in.' })
    expect(faq.id).toBe('faq')
    const answers = faq.querySelectorAll('details')
    expect(answers).toHaveLength(8)
    expect(faq.querySelectorAll('details[open]')).toHaveLength(1)
    expect(answers[0].open).toBe(true)
    expect(
      screen
        .getByRole('link', { name: 'account recovery' })
        .getAttribute('href'),
    ).toBe('/recover')
    const question = screen.getByText('What if I lose my recovery key?')
    fireEvent.click(question)
    expect(answers[1].open).toBe(true)
    expect(answers[0].open).toBe(true)
    fireEvent.click(question)
    expect(answers[1].open).toBe(false)
  })
  it('links to the privacy comparison and source from the relevant answers', () => {
    render(<FaqSection />)
    fireEvent.click(screen.getByText('Can Lock Room read my saved passwords?'))
    expect(
      screen.getByRole('link', { name: /Compare what/ }).getAttribute('href'),
    ).toBe('#security')
    fireEvent.click(screen.getByText('Is Lock Room open source?'))
    expect(
      screen
        .getByRole('link', { name: 'GitHub repository' })
        .getAttribute('href'),
    ).toBe('https://github.com/konton-pro/lock-room')
  })
})
