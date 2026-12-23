import { createFileRoute } from '@tanstack/react-router'
import { LoginForm } from '@/components/login/login-form'
import { authHead } from '@/components/auth/auth-layout'

export const Route = createFileRoute('/login')({
  component: LoginForm,
  head: () => authHead('Sign in'),
})
