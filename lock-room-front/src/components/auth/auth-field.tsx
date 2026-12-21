import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

const messages: Record<string, string> = {
  NAME_REQUIRED: 'Enter your display name.',
  INVALID_EMAIL_FORMAT: 'Enter a valid email address.',
  MIN_8_CHARS_REQUIRED: 'Use at least 8 characters.',
  PASSWORDS_DO_NOT_MATCH: 'Passwords do not match.',
  INVALID_RECOVERY_KEY_FORMAT: 'Enter all 64 characters of your recovery key.',
}

interface AuthFieldProps {
  id:
    | 'name'
    | 'email'
    | 'password'
    | 'currentPassword'
    | 'confirmPassword'
    | 'newPassword'
    | 'recoveryKey'
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
  login?: boolean
}

export function AuthField({
  id,
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  login,
}: AuthFieldProps) {
  const [visible, setVisible] = useState(false)
  const recovery = id === 'recoveryKey'
  const secret = id !== 'name' && id !== 'email'
  const hint = !login && (id === 'password' || id === 'newPassword')
  return (
    <div className="auth-field">
      <div className="flex items-center justify-between">
        <label htmlFor={id}>{label}</label>
        {login && id === 'password' && (
          <Link className="forgot" to="/recover">
            Forgot password?
          </Link>
        )}
      </div>
      <div className="auth-control">
        <span aria-hidden="true">&gt;</span>
        <input
          id={id}
          name={id}
          required
          type={
            secret && !visible ? 'password' : id === 'email' ? 'email' : 'text'
          }
          autoComplete={
            recovery
              ? 'off'
              : secret
                ? login || id === 'currentPassword'
                  ? 'current-password'
                  : 'new-password'
                : id
          }
          autoCapitalize={recovery ? 'none' : undefined}
          spellCheck={secret ? false : undefined}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-info` : undefined}
        />
        {secret && (
          <button
            type="button"
            aria-controls={id}
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? '[ HIDE ]' : '[ SHOW ]'}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-info`} className="auth-error" role="alert">
          {messages[error] ?? error}
        </p>
      ) : (
        hint && (
          <small id={`${id}-info`}>
            {value.length >= 8 && '✓ '}At least 8 characters
          </small>
        )
      )}
    </div>
  )
}

export function AuthSubmit({
  pending,
  label,
}: {
  pending: boolean
  label: string
}) {
  return (
    <button
      type="submit"
      className="site-button primary"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? 'Processing…' : label} <ArrowRight size={20} />
    </button>
  )
}
