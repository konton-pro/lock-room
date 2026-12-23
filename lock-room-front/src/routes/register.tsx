import { createFileRoute } from '@tanstack/react-router'
import { RegisterForm } from '@/components/register/register-form'
import { authHead } from '@/components/auth/auth-layout'

export const Route = createFileRoute('/register')({
  component: RegisterForm,
  head: () => authHead('Create vault'),
})
