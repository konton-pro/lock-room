import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { KeyRound, ShieldCheck, Trash2 } from 'lucide-react'
import { PinCodeInput } from '@/components/auth/pin-code-input'
import { useI18n } from '@/lib/i18n'
import {
  PIN_MAX_ATTEMPTS,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  isValidPin,
} from '@/lib/pin-unlock'
import { clearClientSessionState } from '@/lib/session'
import { vaultKeyStore } from '@/stores/vault-key-store'

type PinNoticeKind = 'enabled' | 'updated' | 'removed' | null
type PinErrorState =
  | { kind: 'length' }
  | { kind: 'newLength' }
  | { kind: 'mismatch' }
  | { kind: 'newMismatch' }
  | { kind: 'enableFailed' }
  | { kind: 'enterCurrent' }
  | { kind: 'incorrectCurrent'; remaining: number }
  | null

export function PinSettingsPanel() {
  const { t, tPlural } = useI18n()
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(() => vaultKeyStore.hasPinEnabled())
  const [mode, setMode] = useState<'idle' | 'setup' | 'change'>('idle')
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorState, setErrorState] = useState<PinErrorState>(null)
  const [noticeKind, setNoticeKind] = useState<PinNoticeKind>(null)
  const [shakeKey, setShakeKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void vaultKeyStore.refreshPinStatus().then((hasPin) => {
      if (!cancelled) setEnabled(hasPin)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const resetForm = () => {
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
    setErrorState(null)
    setMode('idle')
  }

  const triggerError = (nextError: NonNullable<PinErrorState>) => {
    setShakeKey((prev) => prev + 1)
    setErrorState(nextError)
  }

  const handleEnable = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorState(null)
    setNoticeKind(null)
    if (!isValidPin(newPin)) {
      triggerError({ kind: 'length' })
      return
    }
    if (newPin !== confirmPin) {
      triggerError({ kind: 'mismatch' })
      return
    }
    setBusy(true)
    try {
      await vaultKeyStore.enablePin(newPin)
      setEnabled(true)
      setNoticeKind('enabled')
      resetForm()
    } catch {
      triggerError({ kind: 'enableFailed' })
    } finally {
      setBusy(false)
    }
  }

  const handleChange = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorState(null)
    setNoticeKind(null)
    if (!isValidPin(currentPin)) {
      triggerError({ kind: 'enterCurrent' })
      return
    }
    if (!isValidPin(newPin)) {
      triggerError({ kind: 'newLength' })
      return
    }
    if (newPin !== confirmPin) {
      triggerError({ kind: 'newMismatch' })
      return
    }
    setBusy(true)
    try {
      const result = await vaultKeyStore.changePin(currentPin, newPin)
      if (result.status === 'updated') {
        setNoticeKind('updated')
        resetForm()
        return
      }
      if (result.status === 'invalid') {
        setCurrentPin('')
        triggerError({
          kind: 'incorrectCurrent',
          remaining: result.remainingAttempts,
        })
        return
      }
      if (result.status === 'exhausted') {
        clearClientSessionState()
        void navigate({ to: '/login', replace: true })
        return
      }
      setEnabled(false)
      resetForm()
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    setBusy(true)
    setErrorState(null)
    setNoticeKind(null)
    try {
      await vaultKeyStore.disablePin()
      setEnabled(false)
      resetForm()
      setNoticeKind('removed')
    } finally {
      setBusy(false)
    }
  }

  const notice =
    noticeKind === 'enabled'
      ? t('pin.notice.enabled')
      : noticeKind === 'updated'
        ? t('pin.notice.updated')
        : noticeKind === 'removed'
          ? t('pin.notice.removed')
          : null

  const error = !errorState
    ? null
    : errorState.kind === 'length'
      ? t('pin.error.length', { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH })
      : errorState.kind === 'newLength'
        ? t('pin.error.newLength', { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH })
        : errorState.kind === 'mismatch'
          ? t('pin.error.mismatch')
          : errorState.kind === 'newMismatch'
            ? t('pin.error.newMismatch')
            : errorState.kind === 'enableFailed'
              ? t('pin.error.enableFailed')
              : errorState.kind === 'enterCurrent'
                ? t('pin.error.enterCurrent')
                : tPlural('pin.error.incorrectCurrent', errorState.remaining)

  const newPinStatus =
    newPin.length === 0
      ? t('unlock.digitsRange', { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH })
      : t('unlock.digitsCount', {
          count: newPin.length,
          min: PIN_MIN_LENGTH,
          max: PIN_MAX_LENGTH,
        })
  const newPinTone = newPin.length >= PIN_MIN_LENGTH ? 'ok' : 'neutral'

  const confirmHasValue = confirmPin.length > 0
  const confirmMatches = confirmHasValue && confirmPin === newPin
  const confirmStatus = confirmHasValue
    ? confirmMatches
      ? t('pin.match')
      : t('pin.mismatch')
    : t('pin.repeat')
  const confirmTone = confirmHasValue
    ? confirmMatches
      ? 'ok'
      : 'error'
    : 'neutral'

  return (
    <div className="session-security-control pin-settings-card">
      <div className="pin-settings-header">
        <div className="session-security-label">
          <KeyRound size={15} aria-hidden="true" />
          {t('pin.title')}
        </div>
        <span className={enabled ? 'pin-badge active' : 'pin-badge'}>
          <span className="pin-badge-dot" aria-hidden="true" />
          {enabled ? t('pin.enabled') : t('pin.disabled')}
        </span>
      </div>
      <p>
        {t('pin.description', {
          min: PIN_MIN_LENGTH,
          max: PIN_MAX_LENGTH,
          maxAttempts: PIN_MAX_ATTEMPTS,
        })}
      </p>

      <div className="pin-spec-strip" aria-label={t('pin.policyAria')}>
        <span>
          {t('pin.specDigits', { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH })}
        </span>
        <span>{t('pin.specAttempts', { max: PIN_MAX_ATTEMPTS })}</span>
        <span>{t('pin.specLocal')}</span>
      </div>

      {notice && (
        <p className="pin-notice" role="status">
          <ShieldCheck size={14} aria-hidden="true" />
          {notice}
        </p>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      {mode === 'idle' && !enabled && (
        <div className="pin-actions">
          <button
            type="button"
            className="ghost"
            disabled={busy || !vaultKeyStore.canConfigurePin()}
            onClick={() => {
              setNoticeKind(null)
              setErrorState(null)
              setMode('setup')
            }}
          >
            {t('pin.setupBtn')}
          </button>
        </div>
      )}

      {mode === 'idle' && enabled && (
        <div className="pin-actions">
          <button
            type="button"
            className="ghost"
            disabled={busy}
            onClick={() => {
              setNoticeKind(null)
              setErrorState(null)
              setMode('change')
            }}
          >
            {t('pin.changeBtn')}
          </button>
          <button
            type="button"
            className="ghost pin-remove"
            disabled={busy}
            onClick={() => void handleRemove()}
          >
            <Trash2 size={14} aria-hidden="true" /> {t('pin.removeBtn')}
          </button>
        </div>
      )}

      {mode === 'setup' && (
        <form
          className="pin-form"
          noValidate
          onSubmit={(event) => void handleEnable(event)}
        >
          <PinCodeInput
            id="pin-setup-new"
            label={t('pin.newLabel')}
            value={newPin}
            onChange={(digits) => {
              setNewPin(digits)
              if (errorState) setErrorState(null)
            }}
            autoFocus
            compact
            disabled={busy}
            invalid={Boolean(error && !isValidPin(newPin))}
            shakeKey={shakeKey}
            statusText={newPinStatus}
            statusTone={newPinTone}
          />
          <PinCodeInput
            id="pin-setup-confirm"
            label={t('pin.confirmLabel')}
            value={confirmPin}
            onChange={(digits) => {
              setConfirmPin(digits)
              if (errorState) setErrorState(null)
            }}
            compact
            disabled={busy}
            invalid={Boolean(
              error && isValidPin(newPin) && newPin !== confirmPin,
            )}
            shakeKey={shakeKey}
            statusText={confirmStatus}
            statusTone={confirmTone}
          />
          <div className="pin-actions">
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={resetForm}
            >
              {t('common.cancel')}
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? t('common.saving') : t('pin.enableSubmit')}
            </button>
          </div>
        </form>
      )}

      {mode === 'change' && (
        <form
          className="pin-form pin-form--change"
          noValidate
          onSubmit={(event) => void handleChange(event)}
        >
          <div className="pin-form-current">
            <PinCodeInput
              id="pin-change-current"
              label={t('pin.currentLabel')}
              value={currentPin}
              onChange={(digits) => {
                setCurrentPin(digits)
                if (errorState) setErrorState(null)
              }}
              autoFocus
              compact
              disabled={busy}
              invalid={Boolean(error && !isValidPin(currentPin))}
              shakeKey={shakeKey}
            />
          </div>
          <PinCodeInput
            id="pin-change-new"
            label={t('pin.newLabel')}
            value={newPin}
            onChange={(digits) => {
              setNewPin(digits)
              if (errorState) setErrorState(null)
            }}
            compact
            disabled={busy}
            invalid={Boolean(error && !isValidPin(newPin))}
            shakeKey={shakeKey}
            statusText={newPinStatus}
            statusTone={newPinTone}
          />
          <PinCodeInput
            id="pin-change-confirm"
            label={t('pin.confirmNewLabel')}
            value={confirmPin}
            onChange={(digits) => {
              setConfirmPin(digits)
              if (errorState) setErrorState(null)
            }}
            compact
            disabled={busy}
            invalid={Boolean(
              error && isValidPin(newPin) && newPin !== confirmPin,
            )}
            shakeKey={shakeKey}
            statusText={confirmStatus}
            statusTone={confirmTone}
          />
          <div className="pin-actions">
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={resetForm}
            >
              {t('common.cancel')}
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? t('pin.updating') : t('pin.updateSubmit')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
