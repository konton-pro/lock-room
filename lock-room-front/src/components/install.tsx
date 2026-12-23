import { manualInstructions } from '@/lib/install-platform'
import type { Installation } from '@/lib/install-prompt'
import { INSTALL_CHANGE } from '@/lib/install-prompt'
import { createContext, useContext, useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import type { ReactNode } from 'react'

const failure = {
  message:
    'Não foi possível abrir a instalação. Procure a opção de instalar no menu do navegador.',
}
type Option = Installation | string | typeof failure | null
const dismissal = 'lock-room:install-dismissed'

function useInstallation() {
  const [option, setOption] = useState<Option>(null)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const display = window.matchMedia('(display-mode: standalone)')
    const state = window.lockRoomInstall
    function syncDismissal(event: StorageEvent) {
      if (event.key === dismissal || event.key === null)
        setDismissed(event.newValue === '1')
    }
    function refresh() {
      const standalone =
        display.matches || ('standalone' in navigator && navigator.standalone)
      if (state?.installed || standalone) setOption(null)
      else if (state?.available) setOption(state)
      else if (state?.failed) setOption(failure)
      else setOption(manualInstructions(navigator))
    }
    try {
      setDismissed(localStorage.getItem(dismissal) === '1')
    } catch {
      /* Storage restricted */
    }
    refresh()
    window.addEventListener('storage', syncDismissal)
    window.addEventListener(INSTALL_CHANGE, refresh)
    display.addEventListener('change', refresh)
    return () => {
      window.removeEventListener('storage', syncDismissal)
      window.removeEventListener(INSTALL_CHANGE, refresh)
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
  }
}

const Context = createContext<ReturnType<typeof useInstallation> | null>(null)
export function InstallProvider({ children }: { children: ReactNode }) {
  const value = useInstallation()
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function Install({
  placement,
  pathname,
}: {
  placement: 'floating' | 'settings'
  pathname?: string
}) {
  const state = useContext(Context)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    setExpanded(false)
  }, [pathname, state?.option])
  const floating = placement === 'floating'
  if (!state?.option || (floating && state.dismissed)) return null
  const { option, dismiss } = state
  const manual = typeof option === 'string'
  const failed = !manual && 'message' in option
  function install() {
    if (manual) {
      setExpanded(!expanded)
      return
    }
    if (!failed) void option.request()
  }
  return (
    <div
      lang="pt-BR"
      className={
        floating
          ? 'install-float'
          : 'my-4 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm'
      }
      onKeyDown={(e) => {
        if (e.key === 'Escape') setExpanded(false)
      }}
    >
      {!floating && <h2 className="mr-auto">Aplicativo</h2>}
      {!failed && (
        <button
          type="button"
          aria-expanded={manual ? expanded : undefined}
          onClick={install}
          className={
            floating
              ? 'install-trigger'
              : 'inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-strong)] px-3 py-2 hover:bg-[var(--surface-hover)]'
          }
        >
          <Download size={18} aria-hidden />
          {floating ? (
            <span lang="en">Install app</span>
          ) : (
            'Instalar aplicativo'
          )}
        </button>
      )}
      {floating && (
        <button
          type="button"
          aria-label="Ocultar atalho de instalação"
          title="Ocultar atalho de instalação"
          onClick={dismiss}
        >
          <X size={15} aria-hidden />
        </button>
      )}
      {(failed || (manual && expanded)) && (
        <p role="status" className="mt-2 w-full">
          {failed ? option.message : option}
        </p>
      )}
    </div>
  )
}
