import { Link } from '@tanstack/react-router'
import { ClientStatus } from '@/components/landing/site-elements'
import { VaultArt } from '@/components/landing/vault-art'
import { UpgradePanel } from '@/components/upgrade/upgrade-panel'
import { useVaultUpgrade } from '@/hooks/use-vault-upgrade'
import type { UpgradeStep } from '@/hooks/use-vault-upgrade'

const screens: Record<
  UpgradeStep,
  {
    label: string
    title: string
    intro: string
    status: string
    shape: 'key' | 'fingerprint'
  }
> = {
  upgrade: {
    label: 'Security upgrade',
    title: 'Upgrade your vault.',
    intro:
      'Your master password will stay on this device, even when you sign in.',
    status: 'UPGRADE_AUTH',
    shape: 'fingerprint',
  },
  working: {
    label: 'Security upgrade · 01 / 02',
    title: 'Upgrading your vault.',
    intro:
      'Everything runs in your browser. Your entries are not re-encrypted.',
    status: 'UPGRADE_AUTH',
    shape: 'key',
  },
  confirm: {
    label: 'Security upgrade · 02 / 02',
    title: 'Confirm password.',
    intro:
      'Sign in once with the upgraded credential to prove it opens your vault.',
    status: 'VERIFY_UPGRADE',
    shape: 'fingerprint',
  },
  verifying: {
    label: 'Security upgrade · 02 / 02',
    title: 'Confirm password.',
    intro:
      'Sign in once with the upgraded credential to prove it opens your vault.',
    status: 'VERIFY_UPGRADE',
    shape: 'fingerprint',
  },
  done: {
    label: 'Security upgrade',
    title: 'Vault upgraded.',
    intro: 'Sign in on your other devices with the same password.',
    status: 'VAULT_ACCESS',
    shape: 'key',
  },
  failed: {
    label: 'Security upgrade',
    title: 'Upgrade didn’t finish.',
    intro:
      'Nothing changed. Your vault, password and recovery key work as before.',
    status: 'UPGRADE_AUTH',
    shape: 'fingerprint',
  },
}

export const UpgradePage = () => {
  const upgrade = useVaultUpgrade()
  const content = screens[upgrade.step]
  return (
    <div data-screen="login" className="landing auth-page relative z-1">
      <header className="site-header site-width flex items-center justify-between">
        <Link to="/" className="brand">
          <span>[</span> LOCK-ROOM <span>]</span>
        </Link>
      </header>
      <main className="auth-main">
        <section className="auth-panel">
          <p className="auth-label">[ {content.label} ]</p>
          <h1 aria-live="polite">{content.title}</h1>
          <p className="auth-intro">{content.intro}</p>
          <UpgradePanel upgrade={upgrade} />
        </section>
        <div className="auth-art">
          <VaultArt shape={content.shape} />
          <div aria-hidden="true" className="site-label">
            {content.shape === 'key' ? 'Your keys.' : 'Your secrets.'}
          </div>
        </div>
      </main>
      <footer className="hero-status site-width flex items-center justify-between">
        <ClientStatus />
        <span className="section-index">{content.status}</span>
      </footer>
    </div>
  )
}
