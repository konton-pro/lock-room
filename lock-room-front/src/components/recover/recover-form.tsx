import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useRecoverForm } from '@/hooks/use-recover-form'
import { useI18n } from '@/lib/i18n'

export function RecoverForm() {
  const { t } = useI18n()
  const { step, verifyForm, resetForm, error, clearError } = useRecoverForm()
  return (
    <AuthLayout screen={step}>
      {step === 'verify' ? (
        <form
          key="verify"
          noValidate
          onChange={clearError}
          onSubmit={(event) => {
            event.preventDefault()
            if (!verifyForm.state.isSubmitting) void verifyForm.handleSubmit()
          }}
        >
          <div className="auth-fields">
            <verifyForm.Field name="email">
              {(field) => (
                <AuthField
                  id="email"
                  label={t('login.emailLabel')}
                  placeholder={t('login.emailPlaceholder')}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={field.state.meta.errors[0]?.message}
                />
              )}
            </verifyForm.Field>
            <verifyForm.Field name="recoveryKey">
              {(field) => (
                <AuthField
                  id="recoveryKey"
                  label={t('recover.recoveryKeyLabel')}
                  placeholder={t('recover.recoveryKeyPlaceholder')}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={field.state.meta.errors[0]?.message}
                />
              )}
            </verifyForm.Field>
          </div>
          {error && (
            <p className="auth-error" role="alert">
              {t('recover.verifyError')}
            </p>
          )}
          <verifyForm.Subscribe selector={(state) => state.isSubmitting}>
            {(pending) => (
              <AuthSubmit label={t('recover.verifySubmit')} pending={pending} />
            )}
          </verifyForm.Subscribe>
        </form>
      ) : (
        <form
          key="reset"
          noValidate
          onChange={clearError}
          onSubmit={(event) => {
            event.preventDefault()
            if (!resetForm.state.isSubmitting) void resetForm.handleSubmit()
          }}
        >
          <div className="auth-fields">
            <resetForm.Field name="newPassword">
              {(field) => (
                <AuthField
                  id="newPassword"
                  label={t('recover.newPasswordLabel')}
                  placeholder={t('register.passwordPlaceholder')}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={field.state.meta.errors[0]?.message}
                />
              )}
            </resetForm.Field>
            <resetForm.Field name="confirmPassword">
              {(field) => (
                <AuthField
                  id="confirmPassword"
                  label={t('register.confirmLabel')}
                  placeholder={t('register.confirmPlaceholder')}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  error={field.state.meta.errors[0]?.message}
                />
              )}
            </resetForm.Field>
          </div>
          {error && (
            <p className="auth-error" role="alert">
              {t('recover.resetError')}
            </p>
          )}
          <resetForm.Subscribe selector={(state) => state.isSubmitting}>
            {(pending) => (
              <AuthSubmit label={t('recover.resetSubmit')} pending={pending} />
            )}
          </resetForm.Subscribe>
        </form>
      )}
    </AuthLayout>
  )
}
