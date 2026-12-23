import { createFileRoute, redirect } from '@tanstack/react-router'
import { authHead } from '@/components/auth/auth-layout'
import { UnlockForm } from '@/components/auth/unlock-form'
import { hasPinUnlockSession, hasUnlockedSession } from '@/lib/session'

export const Route = createFileRoute('/unlock')({
  ssr: false,
  head: () => authHead('Unlock vault'),
  beforeLoad: async ({ context }) => {
    if (await hasUnlockedSession(context.queryClient)) {
      throw redirect({ to: '/dashboard' })
    }
    if (!(await hasPinUnlockSession(context.queryClient))) {
      throw redirect({ to: '/login' })
    }
  },
  component: UnlockForm,
})
