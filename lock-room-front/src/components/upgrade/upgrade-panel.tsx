import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  KeyRound,
  Monitor,
} from 'lucide-react'
import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import type { useVaultUpgrade } from '@/hooks/use-vault-upgrade'

type Upgrade = ReturnType<typeof useVaultUpgrade>

const KeepOpen = () => (
  <p>Keep this page open until the upgrade is confirmed.</p>
)

export const UpgradePanel = ({ upgrade }: { upgrade: Upgrade }) => {
  const { step, error, progress } = upgrade

  if (step === 'upgrade')
    return (
      <>
        <div className="upgrade-notes">
          <p>
            <Check size={19} strokeWidth={1.5} /> Your entries stay exactly as
            they are.
          </p>
          <p>
            <KeyRound size={19} strokeWidth={1.5} /> Your recovery key keeps
            working.
          </p>
          <p>
            <Monitor size={19} strokeWidth={1.5} /> Other devices will be signed
            out.
          </p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void upgrade.start()
          }}
        >
          <AuthSubmit pending={false} label="Upgrade vault" />
        </form>
        <div className="auth-switch">
          Prefer your recovery key?
          <Link to="/recover">
            Use recovery key <ArrowUpRight size={15} />
          </Link>
        </div>
      </>
    )

  if (step === 'working')
    return (
      <div className="upgrade-result" role="status">
        <p>Creating your new sign-in…</p>
        <progress className="upgrade-progress" aria-label="Vault upgrade" />
        <KeepOpen />
      </div>
    )

  if (step === 'confirm')
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void upgrade.confirm()
        }}
      >
        <div className="auth-fields">
          <AuthField
            id="currentPassword"
            label="Master password"
            placeholder="Enter your password"
            value={upgrade.confirmation}
            onChange={upgrade.setConfirmation}
            onBlur={() => undefined}
            error={error ?? undefined}
          />
        </div>
        <AuthSubmit pending={false} label="Confirm upgrade" />
      </form>
    )

  if (step === 'verifying')
    return (
      <div className="upgrade-result" role="status">
        <p>Checking your vault…</p>
        {progress.total > 0 && (
          <p>
            {progress.done} / {progress.total} entries
          </p>
        )}
        <progress
          className="upgrade-progress"
          aria-label="Vault check"
          value={progress.total ? progress.done : undefined}
          max={progress.total || undefined}
        />
        <KeepOpen />
      </div>
    )

  if (step === 'done')
    return (
      <div className="upgrade-result" role="status">
        <p>
          <Check size={17} className="upgrade-ok" />
          {progress.total} {progress.total === 1 ? 'entry' : 'entries'}{' '}
          unchanged. Other sessions have ended.
        </p>
        <p>Your recovery key still works. You don’t need a new one.</p>
        <button
          type="button"
          className="site-button primary"
          onClick={upgrade.openVault}
        >
          Open vault <ArrowRight size={20} />
        </button>
      </div>
    )

  return (
    <div className="upgrade-result" role="alert">
      <p className="auth-error">{error}</p>
      <button
        type="button"
        className="site-button primary"
        onClick={upgrade.retry}
      >
        Try again <ArrowRight size={20} />
      </button>
      <div className="auth-switch">
        Not now?
        <button type="button" onClick={upgrade.skip}>
          Open vault <ArrowUpRight size={15} />
        </button>
      </div>
    </div>
  )
}
