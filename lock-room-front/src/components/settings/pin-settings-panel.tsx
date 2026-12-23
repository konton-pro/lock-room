import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { KeyRound, ShieldCheck, Trash2 } from 'lucide-react'
import { PinCodeInput } from '@/components/auth/pin-code-input'
import {
  PIN_MAX_ATTEMPTS,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  isValidPin,
} from '@/lib/pin-unlock'
import { clearClientSessionState } from '@/lib/session'
import { vaultKeyStore } from '@/stores/vault-key-store'

export function PinSettingsPanel() {
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(() => vaultKeyStore.hasPinEnabled())
  const [mode, setMode] = useState<'idle' | 'setup' | 'change'>('idle')
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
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
    setError(null)
    setMode('idle')
  }

  const triggerError = (message: string) => {
    setShakeKey((prev) => prev + 1)
    setError(message)
  }

  const handleEnable = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!isValidPin(newPin)) {
      triggerError(`PIN must be ${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH} digits.`)
      return
    }
    if (newPin !== confirmPin) {
      triggerError('PIN confirmation does not match.')
      return
    }
    setBusy(true)
    try {
      await vaultKeyStore.enablePin(newPin)
      setEnabled(true)
      setNotice('Quick PIN unlock enabled on this browser.')
      resetForm()
    } catch {
      triggerError(
        'Could not enable PIN right now. Sign in again with your master password and retry.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleChange = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!isValidPin(currentPin)) {
      triggerError('Enter your current PIN.')
      return
    }
    if (!isValidPin(newPin)) {
      triggerError(
        `New PIN must be ${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH} digits.`,
      )
      return
    }
    if (newPin !== confirmPin) {
      triggerError('New PIN confirmation does not match.')
      return
    }
    setBusy(true)
    try {
      const result = await vaultKeyStore.changePin(currentPin, newPin)
      if (result.status === 'updated') {
        setNotice('PIN updated.')
        resetForm()
        return
      }
      if (result.status === 'invalid') {
        setCurrentPin('')
        triggerError(
          `Incorrect current PIN. ${result.remainingAttempts} ${result.remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining.`,
        )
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
    setError(null)
    setNotice(null)
    try {
      await vaultKeyStore.disablePin()
      setEnabled(false)
      resetForm()
      setNotice('Quick PIN unlock removed.')
    } finally {
      setBusy(false)
    }
  }

  const newPinStatus =
    newPin.length === 0
      ? `${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digits`
      : `${newPin.length} / ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH}`
  const newPinTone = newPin.length >= PIN_MIN_LENGTH ? 'ok' : 'neutral'

  const confirmHasValue = confirmPin.length > 0
  const confirmMatches = confirmHasValue && confirmPin === newPin
  const confirmStatus = confirmHasValue
    ? confirmMatches
      ? 'Match'
      : 'Mismatch'
    : 'Repeat PIN'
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
          Quick PIN unlock
        </div>
        <span className={enabled ? 'pin-badge active' : 'pin-badge'}>
          <span className="pin-badge-dot" aria-hidden="true" />
          {enabled ? 'Enabled' : 'Disabled'}
        </span>
      </div>
      <p>
        Protect your vault key locally with a {PIN_MIN_LENGTH}–{PIN_MAX_LENGTH}
        -digit PIN on this browser. After {PIN_MAX_ATTEMPTS} wrong attempts, the
        local PIN is wiped and your master password is required.
      </p>

      <div className="pin-spec-strip" aria-label="PIN protection policy">
        <span>
          {PIN_MIN_LENGTH}–{PIN_MAX_LENGTH} DIGITS
        </span>
        <span>{PIN_MAX_ATTEMPTS} ATTEMPTS MAX</span>
        <span>LOCAL BROWSER ONLY</span>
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
              setNotice(null)
              setError(null)
              setMode('setup')
            }}
          >
            Set up PIN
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
              setNotice(null)
              setError(null)
              setMode('change')
            }}
          >
            Change PIN
          </button>
          <button
            type="button"
            className="ghost pin-remove"
            disabled={busy}
            onClick={() => void handleRemove()}
          >
            <Trash2 size={14} aria-hidden="true" /> Remove PIN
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
            label="New PIN"
            value={newPin}
            onChange={(digits) => {
              setNewPin(digits)
              if (error) setError(null)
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
            label="Confirm PIN"
            value={confirmPin}
            onChange={(digits) => {
              setConfirmPin(digits)
              if (error) setError(null)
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
              Cancel
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Saving…' : 'Enable PIN'}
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
              label="Current PIN"
              value={currentPin}
              onChange={(digits) => {
                setCurrentPin(digits)
                if (error) setError(null)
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
            label="New PIN"
            value={newPin}
            onChange={(digits) => {
              setNewPin(digits)
              if (error) setError(null)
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
            label="Confirm new PIN"
            value={confirmPin}
            onChange={(digits) => {
              setConfirmPin(digits)
              if (error) setError(null)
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
              Cancel
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Updating…' : 'Update PIN'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
