import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Delete, KeyRound } from 'lucide-react'
import { AuthLayout } from './auth-layout'
import { AuthSubmit } from './auth-field'
import { PinCodeInput } from './pin-code-input'
import {
  PIN_MAX_ATTEMPTS,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  isValidPin,
  loadPinUnlockRecord,
} from '@/lib/pin-unlock'
import { clearClientSessionState } from '@/lib/session'
import { vaultKeyStore } from '@/stores/vault-key-store'

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const
const ATTEMPT_SLOTS = Array.from({ length: PIN_MAX_ATTEMPTS }, (_, i) => i)

export function UnlockForm() {
  const navigate = useNavigate()
  const [pin, setPin] = useState('')
  const [pending, setPending] = useState(false)
  const [accountName, setAccountName] = useState<string | null>(null)
  const [remainingAttempts, setRemainingAttempts] = useState(PIN_MAX_ATTEMPTS)
  const [error, setError] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void loadPinUnlockRecord().then((record) => {
      if (cancelled) return
      if (!record) {
        clearClientSessionState()
        void navigate({ to: '/login', replace: true })
        return
      }
      setAccountName(record.name)
      const remaining = Math.max(0, PIN_MAX_ATTEMPTS - record.failedAttempts)
      setRemainingAttempts(remaining)
      if (record.failedAttempts > 0) {
        setError(
          `${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining before full sign-in is required.`,
        )
      }
    })
    return () => {
      cancelled = true
    }
  }, [navigate])

  const useMasterPassword = () => {
    clearClientSessionState()
    void navigate({ to: '/login', replace: true })
  }

  const updatePin = (digits: string) => {
    setPin(digits)
    if (error) setError(null)
  }

  const appendDigit = (digit: string) => {
    if (pending || pin.length >= PIN_MAX_LENGTH) return
    updatePin(pin + digit)
  }

  const backspaceDigit = () => {
    if (pending || pin.length === 0) return
    updatePin(pin.slice(0, -1))
  }

  const clearDigits = () => {
    if (pending || pin.length === 0) return
    updatePin('')
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return
    if (!isValidPin(pin)) {
      setShakeKey((prev) => prev + 1)
      setError(
        `Enter a ${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH}-digit numeric PIN.`,
      )
      return
    }
    setPending(true)
    setError(null)
    try {
      const result = await vaultKeyStore.unlockWithPin(pin)
      if (result.status === 'unlocked') {
        void navigate({ to: '/dashboard', replace: true })
        return
      }
      if (result.status === 'invalid') {
        setPin('')
        setRemainingAttempts(result.remainingAttempts)
        setShakeKey((prev) => prev + 1)
        setError(
          `Invalid PIN. ${result.remainingAttempts} ${result.remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining.`,
        )
        return
      }
      clearClientSessionState()
      void navigate({ to: '/login', replace: true })
    } finally {
      setPending(false)
    }
  }

  const lengthStatus =
    pin.length === 0
      ? `${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digits`
      : `${pin.length} / ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH}`

  return (
    <AuthLayout screen="unlock" paused={pending}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)}>
        <div className="unlock-meta">
          {accountName ? (
            <p className="unlock-account" role="status">
              Signed in as <strong>{accountName}</strong>
            </p>
          ) : (
            <span />
          )}
          <div
            className="unlock-attempts"
            aria-label={`${remainingAttempts} of ${PIN_MAX_ATTEMPTS} PIN attempts remaining`}
          >
            <span className="unlock-attempt-pips" aria-hidden="true">
              {ATTEMPT_SLOTS.map((index) => (
                <span
                  key={index}
                  className={
                    index < remainingAttempts
                      ? 'unlock-pip unlock-pip--active'
                      : 'unlock-pip unlock-pip--spent'
                  }
                />
              ))}
            </span>
            <span className="unlock-attempt-count">
              {remainingAttempts}/{PIN_MAX_ATTEMPTS}
            </span>
          </div>
        </div>

        <div className="unlock-pin-stack">
          <PinCodeInput
            id="unlock-pin"
            label="Quick PIN"
            value={pin}
            onChange={updatePin}
            autoFocus
            invalid={Boolean(error)}
            shakeKey={shakeKey}
            disabled={pending}
            statusText={lengthStatus}
            statusTone={pin.length >= PIN_MIN_LENGTH ? 'ok' : 'neutral'}
          />

          <div
            className="pin-keypad"
            role="group"
            aria-label="Numeric PIN keypad"
          >
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                className="pin-key"
                disabled={pending || pin.length >= PIN_MAX_LENGTH}
                onClick={() => appendDigit(digit)}
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              className="pin-key pin-key--action"
              aria-label="Clear PIN"
              disabled={pending || pin.length === 0}
              onClick={clearDigits}
            >
              CLR
            </button>
            <button
              type="button"
              className="pin-key"
              disabled={pending || pin.length >= PIN_MAX_LENGTH}
              onClick={() => appendDigit('0')}
            >
              0
            </button>
            <button
              type="button"
              className="pin-key pin-key--action"
              aria-label="Backspace"
              disabled={pending || pin.length === 0}
              onClick={backspaceDigit}
            >
              <Delete size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <AuthSubmit pending={pending} label="Unlock vault" />
      </form>
      <div className="auth-switch">
        <span>Forgot your PIN?</span>
        <button
          type="button"
          className="unlock-master-button"
          onClick={useMasterPassword}
        >
          <KeyRound size={15} aria-hidden="true" /> Use master password
        </button>
      </div>
    </AuthLayout>
  )
}
