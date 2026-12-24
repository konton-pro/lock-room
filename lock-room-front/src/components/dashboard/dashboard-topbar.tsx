import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  ChevronDown,
  Download,
  LockKeyhole,
  LogOut,
  Shield,
  Upload,
} from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { LanguageToggle } from '@/components/ui/language-toggle'
import { useOperatorName } from '@/hooks/use-operator-name'
import { useLogout } from '@/hooks/use-logout'
import { useI18n } from '@/lib/i18n'
import { lockClientVault } from '@/lib/session'
import { vaultKeyStore } from '@/stores/vault-key-store'

const subscribePin = (listener: () => void) => vaultKeyStore.subscribe(listener)
const getPinSnapshot = () => vaultKeyStore.hasPinEnabled()
const getServerPinSnapshot = () => false

type Props = {
  onExport?: () => void
  onImport?: () => void
}

export const DashboardTopBar = ({ onExport, onImport }: Props) => {
  const { t } = useI18n()
  const operator = useOperatorName()
  const logout = useLogout()
  const navigate = useNavigate()
  const hasPin = useSyncExternalStore(
    subscribePin,
    getPinSnapshot,
    getServerPinSnapshot,
  )
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  const accountDisplay =
    operator === 'UNKNOWN' ? t('topbar.account') : operator.toLowerCase()
  return (
    <header>
      <Link className="brand" to="/dashboard">
        <span>[</span> LOCK-ROOM <span>]</span>
      </Link>
      <div
        className="account-menu"
        ref={menu}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false)
            trigger.current?.focus()
          }
        }}
      >
        <button
          type="button"
          ref={trigger}
          className="operator"
          aria-label={t('topbar.settingsFor', {
            name:
              operator === 'UNKNOWN'
                ? t('topbar.account').toLowerCase()
                : operator.toLowerCase(),
          })}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <svg viewBox="0 0 7 7" aria-hidden="true">
            <path
              fill="currentColor"
              d="M1 1h1v1H1zM3 1h1v2H3zM5 1h1v1H5zM2 2h1v1H2zM4 2h1v1H4zM1 3h2v2H1zM4 3h2v2H4zM2 5h3v1H2z"
            />
          </svg>
          <span>{accountDisplay}</span>
          <ChevronDown className="account-arrow" />
        </button>
        {open && (
          <nav aria-label={t('topbar.settings')}>
            <p>{t('topbar.settings')}</p>
            <Link to="/settings/security" onClick={() => setOpen(false)}>
              <Shield size={16} /> {t('topbar.security')}
            </Link>
            {hasPin && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  lockClientVault()
                  void navigate({ to: '/unlock', replace: true })
                }}
              >
                <LockKeyhole size={16} /> {t('topbar.lockVault')}
              </button>
            )}
            {onImport && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onImport()
                }}
              >
                <Upload size={16} /> {t('topbar.importVault')}
              </button>
            )}
            {onExport && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onExport()
                }}
              >
                <Download size={16} /> {t('topbar.exportVault')}
              </button>
            )}
          </nav>
        )}
      </div>
      <div className="topbar-lang">
        <LanguageToggle compact />
      </div>
      <button
        className="logout"
        aria-label={t('topbar.logOut')}
        onClick={() => void logout()}
      >
        <span>{t('topbar.logOut')}</span>
        <LogOut />
      </button>
    </header>
  )
}
