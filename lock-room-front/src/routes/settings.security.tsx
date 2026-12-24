import { createFileRoute, redirect } from '@tanstack/react-router'
import { SecurityPage } from '@/components/settings/security-page'
import { getLockedRedirectTarget, hasUnlockedSession } from '@/lib/session'

export const Route = createFileRoute('/settings/security')({
  ssr: false,
  beforeLoad: async ({ context }) => {
    if (!(await hasUnlockedSession(context.queryClient))) {
      throw redirect({ to: await getLockedRedirectTarget(context.queryClient) })
    }
  },
  component: SecurityPage,
})
