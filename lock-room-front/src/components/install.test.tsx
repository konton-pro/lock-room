// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeAll, it, expect, vi } from 'vitest'
import { Install, InstallProvider } from './install'

import { INSTALL_INIT_SCRIPT } from '@/lib/install-prompt'

beforeAll(() => {
  window.eval(INSTALL_INIT_SCRIPT)
})

afterEach(() => {
  if (window.lockRoomInstall) window.lockRoomInstall.installed = false
  cleanup()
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
  fireEvent.click(screen.getByText('Install app'))
  expect(prompt).toHaveBeenCalledOnce()
  expect(screen.queryByRole('button')).toBeNull()
})
it('keeps settings after dismissal and reload', () => {
  mount('iPhone').unmount()
  mount('iPhone')
  fireEvent.click(screen.getByLabelText('Ocultar atalho de instalação'))
  cleanup()
  mount('iPhone')
  expect(screen.queryByText('Install app')).toBeNull()
  fireEvent.click(screen.getByText('Instalar aplicativo'))
  expect(screen.getByText(/Adicionar à Tela de Início/)).toBeTruthy()
})
it('explains the Dock and hides after installation', () => {
  mount('Macintosh Version/18 Safari/')
  fireEvent.click(screen.getByText('Install app'))
  expect(screen.getByText(/Adicionar ao Dock/)).toBeTruthy()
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
  fireEvent.click(screen.getByText('Install app'))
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
    fireEvent.click(screen.getByText('Install app'))
    expect(prompt).toHaveBeenCalledOnce()
  }
})
