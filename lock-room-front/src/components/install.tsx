import { SecurityRow } from '@/components/settings/security-row'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { manualInstructions } from '@/lib/install-platform'
import type { Installation } from '@/lib/install-prompt'
import { INSTALL_CHANGE } from '@/lib/install-prompt'
import { createContext, useContext, useEffect, useState } from 'react'
import { Download, MonitorDown, X } from 'lucide-react'
import type { ReactNode } from 'react'

const failure = { message: 'install.failed' } as const
type Option = Installation | TranslationKey | typeof failure | null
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
  const { t } = useI18n()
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
  const action = !failed && (
    <button
      type="button"
      aria-expanded={manual ? expanded : undefined}
      onClick={install}
      className={floating ? 'install-trigger' : 'ghost'}
    >
      {floating && <Download size={18} aria-hidden />}
      {t('install.action')}
    </button>
  )
  const message = (failed || (manual && expanded)) && (
    <p role="status">{t(failed ? option.message : option)}</p>
  )
  return (
    <div
      className={floating ? 'install-float' : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setExpanded(false)
      }}
    >
      {floating ? (
        <>
          {action}
          <button
            type="button"
            aria-label={t('install.dismiss')}
            title={t('install.dismiss')}
            onClick={dismiss}
          >
            <X size={15} aria-hidden />
          </button>
          {message}
        </>
      ) : (
        <SecurityRow
          icon={MonitorDown}
          title={t('install.title')}
          description={t('install.description')}
          action={action}
        >
          {message}
        </SecurityRow>
      )}
    </div>
  )
}
