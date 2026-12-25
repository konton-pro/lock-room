import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  KeyRound,
  LockKeyhole,
  MonitorOff,
} from 'lucide-react'
import { AuthField } from '@/components/auth/auth-field'
import type { usePasswordChange } from '@/hooks/use-password-change'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { SecurityRow } from './security-row'

const stepKeys: Record<
  'preparing' | 'encrypting' | 'confirm' | 'saving' | 'checking',
  TranslationKey
> = {
  preparing: 'security.step.preparing',
  encrypting: 'security.step.encrypting',
  confirm: 'security.step.confirm',
  saving: 'security.step.saving',
  checking: 'security.step.checking',
}

export function PasswordPanel({
  change,
}: {
  change: ReturnType<typeof usePasswordChange>
}) {
  const { t, tPlural } = useI18n()
  const [editing, setEditing] = useState(false)
  const { phase, field, submit, check, errors, progress, cancel } = change
  const { done, total } = progress

  const passwordField = (id: Parameters<typeof field>[0]) => {
    const { error, ...props } = field(id)
    return { ...props, error: error && t(error) }
  }

  return (
    <SecurityRow
      icon={LockKeyhole}
      title={t('security.passwordTitle')}
      description={t('security.passwordDesc')}
      action={
        phase === 'form' &&
        !editing && (
          <button
            type="button"
            className="ghost"
            onClick={() => setEditing(true)}
          >
            {t('security.submit')}
          </button>
        )
      }
    >
      {phase === 'form' ? (
        editing && (
          <form
            className="security-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <AuthField
              {...passwordField('currentPassword')}
              label={t('security.currentPassword')}
              autoFocus
            />
            <AuthField
              {...passwordField('newPassword')}
              label={t('security.newPassword')}
            />
            <AuthField
              {...passwordField('confirmPassword')}
              label={t('security.confirmNewPassword')}
            />
            <div className="change-notes">
              <p>
                <MonitorOff aria-hidden="true" /> {t('security.noteDevices')}
              </p>
              <p>
                <KeyRound aria-hidden="true" /> {t('security.noteRecovery')}
              </p>
            </div>
            {errors.form && (
              <p className="auth-error" role="alert">
                {t(errors.form)}
              </p>
            )}
            <div className="pin-actions">
              <button
                type="button"
                className="ghost"
                // Blurring a field can show an error and move this button away.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  cancel()
                  setEditing(false)
                }}
              >
                {t('common.cancel')}
              </button>
              <button type="submit" className="primary">
                {t('security.submit')}
              </button>
            </div>
          </form>
        )
      ) : phase === 'success' ? (
        <div className="change-result" role="status">
          <h4>
            <Check aria-hidden="true" /> {t('security.successTitle')}
          </h4>
          <p>
            {total > 0 && tPlural('security.successUpdated', total)}
            {t('security.successSessions')}
          </p>
          <p>{t('security.successRecovery')}</p>
          <Link to="/dashboard" className="security-link">
            {t('common.backToVault')} <ArrowRight size={16} />
          </Link>
        </div>
      ) : phase === 'expired' ? (
        <div className="change-result" role="alert">
          <h4>{t('security.expiredTitle')}</h4>
          <p>{t('security.expiredBody')}</p>
          <Link to="/login" className="security-link">
            {t('auth.switch.signIn')} <ArrowRight size={16} />
          </Link>
        </div>
      ) : phase === 'unknown' ? (
        <div className="change-result" role="alert">
          <h4>{t('security.unknownTitle')}</h4>
          <p>{t('security.unknownBody')}</p>
          <div className="pin-actions">
            <button
              type="button"
              className="primary"
              onClick={() => void check()}
            >
              {t('security.checkStatus')}
            </button>
          </div>
        </div>
      ) : (
        <div className="change-result" role="status">
          <h4>{t(stepKeys[phase])}</h4>
          {phase !== 'preparing' && (
            <p>{tPlural('common.entriesProgress', total, { done })}</p>
          )}
          <progress
            aria-label={t('security.vaultUpdateAria')}
            value={phase === 'encrypting' ? done : undefined}
            max={total || 1}
          />
          <p>{t('security.keepOpen')}</p>
        </div>
      )}
    </SecurityRow>
  )
}
