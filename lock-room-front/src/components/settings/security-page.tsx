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
import '../landing/landing.css'
import '../dashboard/dashboard.css'
import '../auth/auth.css'
import './security.css'

const steps = {
  preparing: 'Verifying your password…',
  encrypting: 'Re-encrypting your vault…',
  confirm: 'Save the new recovery key.',
  saving: 'Saving your vault…',
  checking: 'Checking whether the change was saved…',
}

export function SecurityPage() {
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
            <ArrowLeft size={18} /> Back to vault
          </Link>
        </div>
        <main>
          <section className="security-title">
            <div className="tag">[ Security ]</div>
            <h1>
              Change master
              <br />
              password.
            </h1>
            <div className="key-scene">
              <VaultArt shape="key" paused={locked} />
            </div>
          </section>
          <section aria-label="Change master password" className="change-panel">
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
                    {...field('currentPassword')}
                    label="Current password"
                  />
                  <AuthField {...field('newPassword')} label="New password" />
                  <AuthField
                    {...field('confirmPassword')}
                    label="Confirm new password"
                  />
                </div>
                <div className="change-notes">
                  <p>
                    <Monitor /> Other devices will be signed out.
                  </p>
                  <p>
                    <KeyRound /> You’ll need to save a new recovery key.
                  </p>
                </div>
                {errors.form && (
                  <p className="auth-error" role="alert">
                    {errors.form}
                  </p>
                )}
                <AuthSubmit pending={false} label="Change password" />
              </form>
            ) : phase === 'success' ? (
              <div className="change-result" role="status">
                <h2>
                  <Check /> Password changed.
                </h2>
                <p>
                  {total > 0 &&
                    `${total} ${total === 1 ? 'entry' : 'entries'} updated. `}
                  Other sessions have ended.
                </p>
                <p>
                  Your new recovery key is active. You can discard the old one.
                </p>
                <Link to="/dashboard" className="site-button primary">
                  Back to vault <ArrowRight size={20} />
                </Link>
              </div>
            ) : phase === 'expired' ? (
              <div className="change-result" role="alert">
                <h2>Sign in again.</h2>
                <p>
                  Your session or vault changed. If you saved a new recovery
                  key, keep both keys until you confirm which password works.
                </p>
                <Link to="/login" className="site-button primary">
                  Sign in <ArrowRight size={20} />
                </Link>
              </div>
            ) : phase === 'unknown' ? (
              <div className="change-result" role="alert">
                <h2>Connection lost.</h2>
                <p>
                  We couldn’t confirm the change. Keep both recovery keys and
                  check the result before trying again.
                </p>
                <button
                  type="button"
                  className="site-button primary"
                  onClick={() => void check()}
                >
                  Check status <ArrowRight />
                </button>
              </div>
            ) : (
              <div className="change-result" role="status">
                <h2>{steps[phase]}</h2>
                {phase !== 'preparing' && (
                  <p>
                    {done} / {total} {total === 1 ? 'entry' : 'entries'}
                  </p>
                )}
                <progress
                  aria-label="Vault update"
                  value={phase === 'encrypting' ? done : undefined}
                  max={total || 1}
                />
                <p>Keep this page open until the change is confirmed.</p>
              </div>
            )}
          </section>
          <section
            aria-label="Auto-lock and clipboard"
            className="session-security-panel"
            inert={locked}
          >
            <div className="tag">[ Session_Guard ]</div>
            <div className="session-security-grid">
              <div className="session-security-control">
                <label htmlFor="auto-lock-timeout">
                  <Clock size={15} aria-hidden="true" />
                  Auto-lock timeout
                </label>
                <p>
                  Lock the vault and return to sign in after inactivity on
                  mouse, keyboard and tab focus. A warning appears before
                  locking.
                </p>
                <select
                  id="auto-lock-timeout"
                  aria-label="Auto-lock timeout"
                  value={autoLockMinutes}
                  onChange={(event) => updateAutoLock(event.target.value)}
                >
                  {AUTO_LOCK_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {formatAutoLockOption(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="session-security-control">
                <div className="session-security-label">
                  <ClipboardCheck size={15} aria-hidden="true" />
                  Clipboard auto-clear
                </div>
                <p>
                  Secrets copied from your vault are automatically cleared after{' '}
                  <strong>{clipboardSeconds} seconds</strong>, only if the
                  clipboard still holds the copied value.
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
            action="Confirm password change"
            replacing
            onCancel={cancel}
          />
        </div>
      )}
    </div>
  )
}
