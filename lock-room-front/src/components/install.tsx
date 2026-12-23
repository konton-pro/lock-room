import { createContext, useContext, useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import type { ReactNode } from 'react'

type PromptEvent = Event & { prompt: () => Promise<{ outcome: string }> }
declare global {
  interface Window {
    lockRoomPrompt?: PromptEvent
  }
}
type Option = PromptEvent | string | null
const dismissal = 'lock-room:install-dismissed'

function manualInstructions() {
  const ua = navigator.userAgent
  if (
    /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  )
    return 'No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.'
  if (
    /Macintosh.*Version\/(\d+).*Safari/.test(ua) &&
    Number(ua.match(/Version\/(\d+)/)?.[1]) >= 17
  )
    return 'No Safari, selecione Arquivo → Adicionar ao Dock → Adicionar.'
  return null
}

function useInstallation() {
  const [option, setOption] = useState<Option>(null)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const display = window.matchMedia('(display-mode: standalone)')
    let installed = false
    function refresh() {
      const standalone =
        display.matches || ('standalone' in navigator && navigator.standalone)
      setOption(
        installed || standalone
          ? null
          : (window.lockRoomPrompt ?? manualInstructions()),
      )
    }
    function capture(event: Event) {
      event.preventDefault()
      window.lockRoomPrompt = event as PromptEvent
      refresh()
    }
    function finish() {
      installed = true
      delete window.lockRoomPrompt
      refresh()
    }
    try {
      setDismissed(localStorage.getItem(dismissal) === '1')
    } catch {
      /* Storage restricted */
    }
    refresh()
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', finish)
    display.addEventListener('change', refresh)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', finish)
      display.removeEventListener('change', refresh)
    }
  }, [])
  function dismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(dismissal, '1')
    } catch {
      /* Keep in memory */
    }
  }
  return {
    option,
    dismissed,
    dismiss,
    consume: () => {
      delete window.lockRoomPrompt
      setOption(null)
    },
  }
}

const Context = createContext<ReturnType<typeof useInstallation> | null>(null)
export function InstallProvider({ children }: { children: ReactNode }) {
  const value = useInstallation()
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function Install({
  placement,
}: {
  placement: 'login' | 'settings' | 'banner'
}) {
  const state = useContext(Context)
  const [expanded, setExpanded] = useState(false)
  const banner = placement === 'banner'
  if (!state?.option || (banner && state.dismissed)) return null
  const { option, dismiss, consume } = state
  const manual = typeof option === 'string'
  function install() {
    if (manual) {
      setExpanded(!expanded)
      return
    }
    consume()
    void option.prompt().catch(() => {
      /* Browser may withdraw the prompt */
    })
  }
  return (
    <div
      lang="pt-BR"
      className={
        placement === 'login'
          ? 'login-install text-center text-sm'
          : 'my-4 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm'
      }
    >
      {banner && (
        <p className="flex-auto">
          Acesse seu cofre diretamente pela tela inicial.
        </p>
      )}
      {placement === 'settings' && <h2 className="mr-auto">Aplicativo</h2>}
      {banner && (
        <button
          type="button"
          onClick={dismiss}
          className="cursor-pointer p-2 hover:underline"
        >
          Agora não
        </button>
      )}
      <button
        type="button"
        aria-expanded={manual ? expanded : undefined}
        onClick={install}
        className={
          placement === 'login'
            ? 'site-button install-action'
            : 'inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-strong)] px-3 py-2 hover:bg-[var(--surface-hover)]'
        }
      >
        <Download size={placement === 'login' ? 19 : 16} aria-hidden />
        {banner ? 'Instalar' : 'Instalar aplicativo'}
      </button>
      {banner && (
        <button
          type="button"
          aria-label="Fechar aviso de instalação"
          className="cursor-pointer p-2"
          onClick={dismiss}
        >
          <X size={16} />
        </button>
      )}
      {manual && expanded && (
        <p role="status" className="mt-2 w-full">
          {option}
        </p>
      )}
    </div>
  )
}
