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
import { useI18n } from '@/lib/i18n'

type Upgrade = ReturnType<typeof useVaultUpgrade>

export const UpgradePanel = ({ upgrade }: { upgrade: Upgrade }) => {
  const { t, tPlural } = useI18n()
  const { step, error, progress } = upgrade

  if (step === 'upgrade')
    return (
      <>
        <div className="upgrade-notes">
          <p>
            <Check size={19} strokeWidth={1.5} /> {t('upgrade.note.entries')}
          </p>
          <p>
            <KeyRound size={19} strokeWidth={1.5} />{' '}
            {t('upgrade.note.recovery')}
          </p>
          <p>
            <Monitor size={19} strokeWidth={1.5} /> {t('upgrade.note.devices')}
          </p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void upgrade.start()
          }}
        >
          <AuthSubmit pending={false} label={t('upgrade.submit')} />
        </form>
        <div className="auth-switch">
          {t('upgrade.preferRecovery')}
          <Link to="/recover">
            {t('upgrade.useRecoveryKey')} <ArrowUpRight size={15} />
          </Link>
        </div>
      </>
    )

  if (step === 'working')
    return (
      <div className="upgrade-result" role="status">
        <p>{t('upgrade.creatingSignIn')}</p>
        <progress
          className="upgrade-progress"
          aria-label={t('upgrade.progressAria')}
        />
        <p>{t('upgrade.keepOpen')}</p>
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
            label={t('login.passwordLabel')}
            placeholder={t('login.passwordPlaceholder')}
            value={upgrade.confirmation}
            onChange={upgrade.setConfirmation}
            onBlur={() => undefined}
            error={error ? t(error) : undefined}
          />
        </div>
        <AuthSubmit pending={false} label={t('upgrade.confirmSubmit')} />
      </form>
    )

  if (step === 'verifying')
    return (
      <div className="upgrade-result" role="status">
        <p>{t('upgrade.checkingVault')}</p>
        {progress.total > 0 && (
          <p>
            {tPlural('common.entriesProgress', progress.total, {
              done: progress.done,
            })}
          </p>
        )}
        <progress
          className="upgrade-progress"
          aria-label={t('upgrade.checkAria')}
          value={progress.total ? progress.done : undefined}
          max={progress.total || undefined}
        />
        <p>{t('upgrade.keepOpen')}</p>
      </div>
    )

  if (step === 'done')
    return (
      <div className="upgrade-result" role="status">
        <p>
          <Check size={17} className="upgrade-ok" />
          {tPlural('upgrade.doneSummary', progress.total)}
        </p>
        <p>{t('upgrade.doneRecoveryNote')}</p>
        <button
          type="button"
          className="site-button primary"
          onClick={upgrade.openVault}
        >
          {t('upgrade.openVault')} <ArrowRight size={20} />
        </button>
      </div>
    )

  return (
    <div className="upgrade-result" role="alert">
      <p className="auth-error">{error && t(error)}</p>
      <button
        type="button"
        className="site-button primary"
        onClick={upgrade.retry}
      >
        {t('upgrade.tryAgain')} <ArrowRight size={20} />
      </button>
      <div className="auth-switch">
        {t('upgrade.notNow')}
        <button type="button" onClick={upgrade.skip}>
          {t('upgrade.openVault')} <ArrowUpRight size={15} />
        </button>
      </div>
    </div>
  )
}
