import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useRecoverForm } from '@/hooks/use-recover-form'

export function RecoverForm() {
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
                  label="Email address"
                  placeholder="you@example.com"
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
                  label="Recovery key"
                  placeholder="Paste your recovery key"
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
              Unable to verify your email and recovery key. Check both and try
              again.
            </p>
          )}
          <verifyForm.Subscribe selector={(state) => state.isSubmitting}>
            {(pending) => <AuthSubmit label="Verify key" pending={pending} />}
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
                  label="New master password"
                  placeholder="Create a password"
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
                  label="Confirm password"
                  placeholder="Repeat your password"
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
              Unable to update your password. Please try again.
            </p>
          )}
          <resetForm.Subscribe selector={(state) => state.isSubmitting}>
            {(pending) => (
              <AuthSubmit label="Reset password" pending={pending} />
            )}
          </resetForm.Subscribe>
        </form>
      )}
    </AuthLayout>
  )
}
