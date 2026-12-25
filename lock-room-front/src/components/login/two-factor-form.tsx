import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import { ArrowLeft } from 'lucide-react'
import { AuthLayout } from '@/components/auth/auth-layout'
import { AuthSubmit } from '@/components/auth/auth-field'
import { TwoFactorCodeField } from '@/components/auth/two-factor-code-field'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { isCompleteCode, twoFactorErrorKey } from '@/lib/two-factor'

const EXPIRED_STATUSES = [401, 409]

export function TwoFactorForm({
  verify,
  onExpired,
  onCancel,
}: {
  verify: (code: string) => Promise<void>
  onExpired: () => void
  onCancel: () => void
}) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [backup, setBackup] = useState(false)
  const [pending, setPending] = useState(false)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)
  const [shakeKey, setShakeKey] = useState(0)

  const fail = (key: TranslationKey) => {
    setErrorKey(key)
    setShakeKey((prev) => prev + 1)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return
    if (!isCompleteCode(code)) {
      fail('twoFactor.error.incomplete')
      return
    }
    setPending(true)
    setErrorKey(null)
    try {
      await verify(code)
      void navigate({ to: '/dashboard' })
    } catch (error) {
      if (
        error instanceof HTTPError &&
        EXPIRED_STATUSES.includes(error.response.status)
      ) {
        onExpired()
        return
      }
      setCode('')
      fail(twoFactorErrorKey(error, code))
    } finally {
      setPending(false)
    }
  }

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
            setErrorKey(null)
          }}
          onBackupChange={setBackup}
          invalid={errorKey !== null}
          shakeKey={shakeKey}
        />
        {errorKey && (
          <p className="auth-error" role="alert">
            {t(errorKey)}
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
