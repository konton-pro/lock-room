// @vitest-environment jsdom
import { act, cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { Install, InstallProvider } from './install'

import { resetLocale, setLocale } from '@/lib/i18n'
import { initInstallPrompt } from '@/lib/install-prompt'

const shortcut = () => document.querySelector('.install-trigger')
const settingsButton = () =>
  document.querySelector('.install-settings-card button')

let dispose: () => void
beforeEach(() => {
  dispose = initInstallPrompt()
})

afterEach(() => {
  dispose()
  cleanup()
  resetLocale()
  vi.unstubAllGlobals()
  localStorage.clear()
})
function mount(
  ua = '',
  standalone = false,
  media: EventTarget = document.createDocumentFragment(),
) {
  vi.stubGlobal('navigator', { userAgent: ua, standalone })
  vi.stubGlobal('matchMedia', () => media)
  return render(
    <InstallProvider>
      <Install placement="floating" />
      <Install placement="settings" />
    </InstallProvider>,
  )
}
it('uses a native prompt once', () => {
  mount()
  expect(screen.queryByRole('button')).toBeNull()
  const prompt = vi.fn().mockResolvedValue({ outcome: 'dismissed' })
  fireEvent(window, Object.assign(new Event('beforeinstallprompt'), { prompt }))
  fireEvent.click(shortcut()!)
  expect(prompt).toHaveBeenCalledOnce()
  expect(screen.queryByRole('button')).toBeNull()
})
it('keeps settings after dismissal and reload', () => {
  mount('iPhone').unmount()
  mount('iPhone')
  fireEvent.click(screen.getByLabelText('Hide install shortcut'))
  cleanup()
  mount('iPhone')
  expect(shortcut()).toBeNull()
  fireEvent.click(settingsButton()!)
  expect(screen.getByText(/Add to Home Screen/)).toBeTruthy()
})
it('explains the Dock and hides after installation', () => {
  mount('Macintosh Version/18 Safari/')
  fireEvent.click(shortcut()!)
  expect(screen.getByText(/Add to Dock/)).toBeTruthy()
  fireEvent(window, new Event('appinstalled'))
  expect(screen.queryByRole('button')).toBeNull()
})
it('hides in standalone', () => {
  mount('iPhone', true)
  expect(screen.queryByRole('button')).toBeNull()
})
it('uses an early prompt without restoring it on display changes', () => {
  const display = Object.assign(document.createDocumentFragment(), {
    matches: false,
  })
  const prompt = vi.fn().mockResolvedValue({ outcome: 'dismissed' })
  const event = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    { prompt },
  )
  fireEvent(window, event)
  expect(event.defaultPrevented).toBe(true)
  mount('', false, display)
  fireEvent.click(shortcut()!)
  display.matches = true
  fireEvent(display, new Event('change'))
  display.matches = false
  fireEvent(display, new Event('change'))
  expect(screen.queryByRole('button')).toBeNull()
})

it('captures each new invitation once after mount', () => {
  mount()
  for (let i = 0; i < 2; i++) {
    const prompt = vi.fn().mockResolvedValue({ outcome: 'dismissed' })
    const event = Object.assign(new Event('beforeinstallprompt'), { prompt })
    const prevent = vi.spyOn(event, 'preventDefault')
    fireEvent(window, event)
    expect(prevent).toHaveBeenCalledOnce()
    expect(prompt).not.toHaveBeenCalled()
    fireEvent.click(shortcut()!)
    expect(prompt).toHaveBeenCalledOnce()
  }
})

it('syncs dismissal across tabs without removing settings', () => {
  mount('iPhone')
  fireEvent(
    window,
    new StorageEvent('storage', {
      key: 'lock-room:install-dismissed',
      newValue: '1',
    }),
  )
  expect(shortcut()).toBeNull()
  expect(settingsButton()).toBeTruthy()
  fireEvent(window, new StorageEvent('storage', { key: null }))
  expect(shortcut()).toBeTruthy()
})
it('offers browser instructions when the native prompt fails', async () => {
  mount()
  fireEvent(
    window,
    Object.assign(new Event('beforeinstallprompt'), {
      prompt: vi.fn().mockRejectedValue(new Error('unavailable')),
    }),
  )
  fireEvent.click(shortcut()!)
  expect(await screen.findAllByText(/browser menu/)).toHaveLength(2)
  fireEvent(
    window,
    Object.assign(new Event('beforeinstallprompt'), { prompt: vi.fn() }),
  )
  expect(screen.queryByRole('status')).toBeNull()
  expect(shortcut()).toBeTruthy()
})
it('does not suggest the Dock on old Safari', () => {
  mount('Macintosh Version/16.4 Safari/')
  expect(screen.queryByRole('button')).toBeNull()
})
it('gives native prompts priority over manual instructions', () => {
  mount('iPhone')
  const prompt = vi.fn().mockResolvedValue({ outcome: 'dismissed' })
  fireEvent(window, Object.assign(new Event('beforeinstallprompt'), { prompt }))
  fireEvent.click(shortcut()!)
  expect(prompt).toHaveBeenCalledOnce()
  expect(screen.queryByRole('status')).toBeNull()
})

it('closes instructions across routes without remounting the shortcut', () => {
  vi.stubGlobal('navigator', { userAgent: 'iPhone' })
  vi.stubGlobal('matchMedia', () => document.createDocumentFragment())
  const view = (pathname: string) => (
    <InstallProvider>
      <Install placement="floating" pathname={pathname} />
    </InstallProvider>
  )
  const { rerender } = render(view('/login'))
  const button = screen.getByText('Install app')
  fireEvent.click(button)
  expect(screen.getByRole('status')).toBeTruthy()
  rerender(view('/register'))
  expect(screen.getByText('Install app')).toBe(button)
  expect(screen.queryByRole('status')).toBeNull()
})

it('follows the selected language in both placements', () => {
  mount('iPhone')
  expect(shortcut()?.textContent).toBe('Install app')
  expect(settingsButton()?.textContent).toBe('Install app')
  act(() => setLocale('pt-BR'))
  expect(shortcut()?.textContent).toBe('Instalar app')
  expect(settingsButton()?.textContent).toBe('Instalar app')
  expect(screen.getByLabelText('Ocultar atalho de instalação')).toBeTruthy()
  fireEvent.click(settingsButton()!)
  expect(screen.getByText(/Adicionar à Tela de Início/)).toBeTruthy()
})
