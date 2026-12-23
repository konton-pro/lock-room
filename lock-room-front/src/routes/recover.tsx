import { createFileRoute } from '@tanstack/react-router'
import { RecoverForm } from '@/components/recover/recover-form'
import { authHead } from '@/components/auth/auth-layout'

export const Route = createFileRoute('/recover')({
  component: RecoverForm,
  head: () => authHead('Recover access'),
})
