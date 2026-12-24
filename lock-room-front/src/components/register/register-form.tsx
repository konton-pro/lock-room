import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useRegisterForm } from '@/hooks/use-register-form'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { RecoveryKeyModal } from './recovery-key-modal'

const fields: ReadonlyArray<
  readonly [
    'name' | 'email' | 'password' | 'confirmPassword',
    TranslationKey,
    TranslationKey,
  ]
> = [
  ['name', 'register.nameLabel', 'register.namePlaceholder'],
  ['email', 'register.emailLabel', 'register.emailPlaceholder'],
  ['password', 'register.passwordLabel', 'register.passwordPlaceholder'],
  ['confirmPassword', 'register.confirmLabel', 'register.confirmPlaceholder'],
]

export const RegisterForm = () => {
  const { t } = useI18n()
  const { form, isError, resetMutation, recoveryKey, onRecoveryAcknowledged } =
    useRegisterForm()

  return (
    <AuthLayout screen="register" paused={!!recoveryKey}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!form.state.isSubmitting && !recoveryKey) void form.handleSubmit()
        }}
        onChange={() => {
          if (isError) resetMutation()
        }}
      >
        <div className="auth-fields">
          {fields.map(([id, labelKey, placeholderKey]) => (
            <form.Field key={id} name={id}>
              {(field) => (
                <AuthField
                  id={id}
                  label={t(labelKey)}
                  placeholder={t(placeholderKey)}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={field.state.meta.errors[0]?.message}
                />
              )}
            </form.Field>
          ))}
        </div>
        {isError && (
          <p className="auth-error" role="alert">
            {t('register.error')}
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(pending) => (
            <AuthSubmit pending={pending} label={t('register.submit')} />
          )}
        </form.Subscribe>
      </form>
      {recoveryKey && (
        <RecoveryKeyModal
          recoveryKey={recoveryKey}
          onAcknowledged={onRecoveryAcknowledged}
        />
      )}
    </AuthLayout>
  )
}
