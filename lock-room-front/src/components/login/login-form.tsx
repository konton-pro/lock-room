import { AuthLayout } from '@/components/auth/auth-layout'
import { AuthField, AuthSubmit } from '@/components/auth/auth-field'
import { useLoginForm } from '@/hooks/use-login-form'

export const LoginForm = () => {
  const { form, isError, resetMutation } = useLoginForm()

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
                label="Email address"
                placeholder="you@example.com"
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
                label="Master password"
                placeholder="Enter your password"
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                error={field.state.meta.errors[0]?.message}
              />
            )}
          </form.Field>
        </div>
        {isError && (
          <p className="auth-error" role="alert">
            Unable to sign in. Check your email and password and try again.
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(pending) => <AuthSubmit pending={pending} label="Access vault" />}
        </form.Subscribe>
      </form>
    </AuthLayout>
  )
}
