import { useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { LockKeyhole } from 'lucide-react'
import { useAutoLock } from '@/hooks/use-auto-lock'
import { clearClientSessionState, lockClientVault } from '@/lib/session'
import { vaultKeyStore } from '@/stores/vault-key-store'
import './auto-lock-guard.css'

type Props = {
  onLock?: () => void
}

export function AutoLockGuard({ onLock }: Props) {
  const navigate = useNavigate()
  const handleLock = useCallback(() => {
    if (onLock) {
      clearClientSessionState()
      onLock()
      return
    }
    if (vaultKeyStore.hasPinEnabled()) {
      lockClientVault()
      void navigate({ to: '/unlock', replace: true })
    } else {
      clearClientSessionState()
      void navigate({ to: '/login', replace: true })
    }
  }, [navigate, onLock])

  const { warning, remainingSeconds, stayUnlocked, lockNow } = useAutoLock({
    onLock: handleLock,
  })

  if (!warning || remainingSeconds === null) return null

  return (
    <div
      className="auto-lock-banner"
      role="alert"
      aria-live="assertive"
      aria-label="Inactivity lock warning"
    >
      <div className="auto-lock-copy">
        <LockKeyhole aria-hidden="true" />
        <div>
          <strong>Vault locking soon</strong>
          <p>
            Locking due to inactivity in{' '}
            <span>
              {remainingSeconds} {remainingSeconds === 1 ? 'second' : 'seconds'}
            </span>
            .
          </p>
        </div>
      </div>
      <div className="auto-lock-actions">
        <button type="button" className="auto-lock-secondary" onClick={lockNow}>
          Lock now
        </button>
        <button
          type="button"
          className="auto-lock-primary"
          onClick={stayUnlocked}
        >
          Stay unlocked
        </button>
      </div>
    </div>
  )
}
