import { createFileRoute, redirect } from '@tanstack/react-router'
import { DashboardPage } from '@/components/dashboard/dashboard-page'
import { formatPageTitle } from '@/lib/page-title'
import { getLockedRedirectTarget, hasUnlockedSession } from '@/lib/session'

export const Route = createFileRoute('/dashboard')({
  // The session cookie only exists in the browser. Running this guard during
  // SSR called the API without it, so every reload or new tab was sent to
  // /login even with a valid session.
  ssr: false,
  head: () => ({
    meta: [{ title: formatPageTitle('Vault') }],
  }),
  beforeLoad: async ({ context }) => {
    const unlocked = await hasUnlockedSession(context.queryClient)
    if (!unlocked) {
      throw redirect({ to: await getLockedRedirectTarget(context.queryClient) })
    }
  },
  component: DashboardPage,
})
