import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'

const errorMessageKeys: Record<string, TranslationKey> = {
  NAME_REQUIRED: 'auth.error.NAME_REQUIRED',
  INVALID_EMAIL_FORMAT: 'auth.error.INVALID_EMAIL_FORMAT',
  MIN_8_CHARS_REQUIRED: 'auth.error.MIN_8_CHARS_REQUIRED',
  PASSWORDS_DO_NOT_MATCH: 'auth.error.PASSWORDS_DO_NOT_MATCH',
  INVALID_RECOVERY_KEY_FORMAT: 'auth.error.INVALID_RECOVERY_KEY_FORMAT',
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
    | 'twoFactorPassword'
    | 'backupCode'
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  error?: string
  login?: boolean
  autoFocus?: boolean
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
  autoFocus,
}: AuthFieldProps) {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  const recovery = id === 'recoveryKey'
  const secret = id !== 'name' && id !== 'email' && id !== 'backupCode'
  const hint = !login && (id === 'password' || id === 'newPassword')
  const resolvedError = error
    ? error in errorMessageKeys
      ? t(errorMessageKeys[error])
      : error
    : undefined

  return (
    <div className="auth-field">
      <div className="flex items-center justify-between">
        <label htmlFor={id}>{label}</label>
        {login && id === 'password' && (
          <Link className="forgot" to="/recover">
            {t('auth.field.forgotPassword')}
          </Link>
        )}
      </div>
      <div className="auth-control">
        <span aria-hidden="true">&gt;</span>
        <input
          id={id}
          name={id}
          required
          autoFocus={autoFocus}
          type={
            secret && !visible ? 'password' : id === 'email' ? 'email' : 'text'
          }
          autoComplete={
            recovery || id === 'backupCode'
              ? 'off'
              : secret
                ? login ||
                  id === 'currentPassword' ||
                  id === 'twoFactorPassword'
                  ? 'current-password'
                  : 'new-password'
                : id
          }
          autoCapitalize={recovery ? 'none' : undefined}
          spellCheck={secret || id === 'backupCode' ? false : undefined}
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
            aria-label={`${visible ? t('common.hide') : t('common.show')} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? t('auth.field.hide') : t('auth.field.show')}
          </button>
        )}
      </div>
      {resolvedError ? (
        <p id={`${id}-info`} className="auth-error" role="alert">
          {resolvedError}
        </p>
      ) : (
        hint && (
          <small id={`${id}-info`}>
            {value.length >= 8 && '✓ '}
            {t('auth.field.min8Hint')}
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
  const { t } = useI18n()
  return (
    <button
      type="submit"
      className="site-button primary"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? t('common.processing') : label} <ArrowRight size={20} />
    </button>
  )
}
