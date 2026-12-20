import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { AuthLayout } from '@/components/auth/auth-layout'
import { useRegisterForm } from '@/hooks/use-register-form'
import { RecoveryKeyModal } from './recovery-key-modal'

const fields = [
  ['name', 'Display name', 'Your name'],
  ['email', 'Email address', 'you@example.com'],
  ['password', 'Master password', 'Create a password'],
  ['confirmPassword', 'Confirm password', 'Repeat your password'],
] as const

export const RegisterForm = () => {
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
          {fields.map(([id, label, placeholder]) => (
            <form.Field key={id} name={id}>
              {(field) => (
                <AuthField
                  id={id}
                  label={label}
                  placeholder={placeholder}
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
            Unable to create your vault. Please try again.
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(pending) => <AuthSubmit pending={pending} label="Create vault" />}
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
