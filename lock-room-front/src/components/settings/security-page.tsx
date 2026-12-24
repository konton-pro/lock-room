import { Install } from '@/components/install'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock,
  KeyRound,
  Monitor,
} from 'lucide-react'
import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { DashboardTopBar } from '@/components/dashboard/dashboard-topbar'
import { DashboardFooterMetrics } from '@/components/dashboard/dashboard-footer-metrics'
import { VaultArt } from '@/components/landing/vault-art'
import { RecoveryKeyModal } from '@/components/register/recovery-key-modal'
import { PinSettingsPanel } from './pin-settings-panel'
import { usePasswordChange } from '@/hooks/use-password-change'
import {
  AUTO_LOCK_OPTIONS,
  formatAutoLockOption,
  isAutoLockMinutes,
  loadAutoLockMinutes,
  saveAutoLockMinutes,
} from '@/lib/auto-lock'
import type { AutoLockMinutes } from '@/lib/auto-lock'
import { CLIPBOARD_CLEAR_DELAY_MS } from '@/lib/clipboard-clear'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import '../landing/landing.css'
import '../dashboard/dashboard.css'
import '../auth/auth.css'
import './security.css'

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

export function SecurityPage() {
  const { locale, t, tPlural } = useI18n()
  const {
    phase,
    field,
    submit,
    check,
    errors,
    progress,
    generatedKey,
    confirm,
    cancel,
    locked,
  } = usePasswordChange()
  const { done, total } = progress
  const [autoLockMinutes, setAutoLockMinutes] = useState<AutoLockMinutes>(() =>
    loadAutoLockMinutes(),
  )
  const clipboardSeconds = Math.round(CLIPBOARD_CLEAR_DELAY_MS / 1000)

  const passwordField = (id: Parameters<typeof field>[0]) => {
    const { error, ...props } = field(id)
    return { ...props, error: error && t(error) }
  }

  const updateAutoLock = (rawValue: string) => {
    const parsed = Number(rawValue)
    if (!isAutoLockMinutes(parsed)) return
    setAutoLockMinutes(parsed)
    saveAutoLockMinutes(parsed)
  }
  return (
    <div className="dashboard security-page">
      <div className="dash-width">
        <div inert={locked}>
          <DashboardTopBar />
        </div>
        <div inert={locked}>
          <Link to="/dashboard" className="site-link back">
            <ArrowLeft size={18} /> {t('common.backToVault')}
          </Link>
        </div>
        <main>
          <section className="security-title">
            <div className="tag">[ {t('security.tag')} ]</div>
            <h1>
              {t('security.headingLine1')}
              <br />
              {t('security.headingLine2')}
            </h1>
            <div className="key-scene">
              <VaultArt shape="key" paused={locked} />
            </div>
          </section>
          <section
            aria-label={t('security.sectionAria')}
            className="change-panel"
          >
            {phase === 'form' ? (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  void submit()
                }}
              >
                <div className="auth-fields">
                  <AuthField
                    {...passwordField('currentPassword')}
                    label={t('security.currentPassword')}
                  />
                  <AuthField
                    {...passwordField('newPassword')}
                    label={t('security.newPassword')}
                  />
                  <AuthField
                    {...passwordField('confirmPassword')}
                    label={t('security.confirmNewPassword')}
                  />
                </div>
                <div className="change-notes">
                  <p>
                    <Monitor /> {t('security.noteDevices')}
                  </p>
                  <p>
                    <KeyRound /> {t('security.noteRecovery')}
                  </p>
                </div>
                {errors.form && (
                  <p className="auth-error" role="alert">
                    {t(errors.form)}
                  </p>
                )}
                <AuthSubmit pending={false} label={t('security.submit')} />
              </form>
            ) : phase === 'success' ? (
              <div className="change-result" role="status">
                <h2>
                  <Check /> {t('security.successTitle')}
                </h2>
                <p>
                  {total > 0 && tPlural('security.successUpdated', total)}
                  {t('security.successSessions')}
                </p>
                <p>{t('security.successRecovery')}</p>
                <Link to="/dashboard" className="site-button primary">
                  {t('common.backToVault')} <ArrowRight size={20} />
                </Link>
              </div>
            ) : phase === 'expired' ? (
              <div className="change-result" role="alert">
                <h2>{t('security.expiredTitle')}</h2>
                <p>{t('security.expiredBody')}</p>
                <Link to="/login" className="site-button primary">
                  {t('auth.switch.signIn')} <ArrowRight size={20} />
                </Link>
              </div>
            ) : phase === 'unknown' ? (
              <div className="change-result" role="alert">
                <h2>{t('security.unknownTitle')}</h2>
                <p>{t('security.unknownBody')}</p>
                <button
                  type="button"
                  className="site-button primary"
                  onClick={() => void check()}
                >
                  {t('security.checkStatus')} <ArrowRight />
                </button>
              </div>
            ) : (
              <div className="change-result" role="status">
                <h2>{t(stepKeys[phase])}</h2>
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
          </section>
          <section
            aria-label={t('security.sessionGuardAria')}
            className="session-security-panel"
            inert={locked}
          >
            <div className="tag">[ {t('security.sessionGuardTag')} ]</div>
            <div className="session-security-grid">
              <div className="session-security-control">
                <label htmlFor="auto-lock-timeout">
                  <Clock size={15} aria-hidden="true" />
                  {t('security.autoLockLabel')}
                </label>
                <p>{t('security.autoLockDesc')}</p>
                <select
                  id="auto-lock-timeout"
                  aria-label={t('security.autoLockLabel')}
                  value={autoLockMinutes}
                  onChange={(event) => updateAutoLock(event.target.value)}
                >
                  {AUTO_LOCK_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {formatAutoLockOption(option, locale)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="session-security-control">
                <div className="session-security-label">
                  <ClipboardCheck size={15} aria-hidden="true" />
                  {t('security.clipboardLabel')}
                </div>
                <p>
                  {t('security.clipboardDescBefore')}
                  <strong>
                    {t('security.clipboardDescStrong', {
                      seconds: clipboardSeconds,
                    })}
                  </strong>
                  {t('security.clipboardDescAfter')}
                </p>
              </div>
              <PinSettingsPanel />
              <Install placement="settings" />
            </div>
          </section>
        </main>
        <DashboardFooterMetrics />
      </div>
      {generatedKey && (
        <div className="landing auth-page key-prompt">
          <RecoveryKeyModal
            recoveryKey={generatedKey}
            onAcknowledged={() => void confirm()}
            action={t('security.confirmRecoveryAction')}
            replacing
            onCancel={cancel}
          />
        </div>
      )}
    </div>
  )
}
