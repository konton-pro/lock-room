import { AuthLayout } from '@/components/auth/auth-layout'
import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { TwoFactorForm } from './two-factor-form'
import { useLoginForm } from '@/hooks/use-login-form'
import type { LoginError } from '@/hooks/use-login-form'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'

const LOGIN_ERROR_KEYS: Record<LoginError, TranslationKey> = {
  credentials: 'login.error.credentials',
  'legacy-disabled': 'login.error.legacyDisabled',
  'rate-limited': 'login.error.rateLimited',
  'challenge-expired': 'login.error.challengeExpired',
}

export const LoginForm = () => {
  const { t } = useI18n()
  const { form, error, isError, resetMutation, verifyCode, leaveChallenge } =
    useLoginForm()

  if (verifyCode)
    return (
      <TwoFactorForm
        verify={verifyCode}
        onExpired={() => leaveChallenge('challenge-expired')}
        onCancel={() => leaveChallenge(null)}
      />
    )

  return (
    <AuthLayout>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!form.state.isSubmitting) void form.handleSubmit()
        }}
        onChange={() => {
          if (isError) resetMutation()
        }}
      >
        <div className="auth-fields">
          <form.Field name="email">
            {(field) => (
              <AuthField
                login
                id={field.name}
                label={t('login.emailLabel')}
                placeholder={t('login.emailPlaceholder')}
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                error={field.state.meta.errors[0]?.message}
              />
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <AuthField
                login
                id={field.name}
                label={t('login.passwordLabel')}
                placeholder={t('login.passwordPlaceholder')}
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                error={field.state.meta.errors[0]?.message}
              />
            )}
          </form.Field>
        </div>
        {error && (
          <p className="auth-error" role="alert">
            {t(LOGIN_ERROR_KEYS[error])}
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(pending) => (
            <AuthSubmit pending={pending} label={t('login.submit')} />
          )}
        </form.Subscribe>
      </form>
    </AuthLayout>
  )
}
