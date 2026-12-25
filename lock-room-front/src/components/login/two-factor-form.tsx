import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import { ArrowLeft } from 'lucide-react'
import { AuthLayout } from '@/components/auth/auth-layout'
import { AuthSubmit } from '@/components/auth/auth-field'
import { TwoFactorCodeField } from '@/components/auth/two-factor-code-field'
import { useI18n } from '@/lib/i18n'
import type { VerifyCode } from '@/lib/opaque-sign-in'
import { isCompleteCode, toTwoFactorError } from '@/lib/two-factor'
import type { TwoFactorError } from '@/lib/two-factor'
import { FailedCodesAlert } from './failed-codes-alert'

const EXPIRED_STATUSES = [401, 409]

export function TwoFactorForm({
  verify,
  onExpired,
  onCancel,
}: {
  verify: VerifyCode
  onExpired: () => void
  onCancel: () => void
}) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [backup, setBackup] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<TwoFactorError | null>(null)
  const [failedCodes, setFailedCodes] = useState(0)
  const [shakeKey, setShakeKey] = useState(0)

  const fail = (reason: TwoFactorError) => {
    setError(reason)
    setShakeKey((prev) => prev + 1)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return
    if (!isCompleteCode(code)) {
      fail({ key: 'twoFactor.error.incomplete' })
      return
    }
    setPending(true)
    setError(null)
    try {
      const failed = await verify(code)
      if (failed > 0) setFailedCodes(failed)
      else void navigate({ to: '/dashboard' })
    } catch (cause) {
      if (
        cause instanceof HTTPError &&
        EXPIRED_STATUSES.includes(cause.response.status)
      ) {
        onExpired()
        return
      }
      const reason = await toTwoFactorError(cause, code)
      setCode('')
      fail(reason)
    } finally {
      setPending(false)
    }
  }

  if (failedCodes > 0) return <FailedCodesAlert count={failedCodes} />

  return (
    <AuthLayout
      screen="twoFactor"
      introKey={backup ? 'auth.twoFactor.backupIntro' : undefined}
      paused={pending}
    >
      <form
        className="two-factor-login"
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <TwoFactorCodeField
          value={code}
          onChange={(value) => {
            setCode(value)
            setError(null)
          }}
          onBackupChange={setBackup}
          invalid={error !== null}
          shakeKey={shakeKey}
        />
        {error && (
          <p className="auth-error" role="alert">
            {t(error.key, error.params)}
          </p>
        )}
        <AuthSubmit pending={pending} label={t('login.submit')} />
      </form>
      <div className="auth-switch two-factor-links">
        <button
          type="button"
          className="unlock-master-button"
          onClick={onCancel}
        >
          <ArrowLeft size={15} aria-hidden="true" /> {t('common.backToLogin')}
        </button>
        <Link to="/recover">{t('twoFactor.lostAccess')}</Link>
      </div>
    </AuthLayout>
  )
}
