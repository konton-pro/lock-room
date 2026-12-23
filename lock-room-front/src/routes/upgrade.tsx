import { createFileRoute, redirect } from '@tanstack/react-router'
import { authHead } from '@/components/auth/auth-layout'
import { UpgradePage } from '@/components/upgrade/upgrade-page'
import upgradeCss from '@/components/upgrade/upgrade.css?url'
import { legacyUpgradeStore } from '@/stores/legacy-upgrade-store'

export const Route = createFileRoute('/upgrade')({
  ssr: false,
  beforeLoad: () => {
    if (!legacyUpgradeStore.get()) throw redirect({ to: '/login' })
  },
  head: () => ({
    meta: authHead('Upgrade vault').meta,
    links: [...authHead().links, { rel: 'stylesheet', href: upgradeCss }],
  }),
  component: UpgradePage,
})
