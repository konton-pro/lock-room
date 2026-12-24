import { Link } from '@tanstack/react-router'
import { ClientStatus } from '@/components/landing/site-elements'
import { VaultArt } from '@/components/landing/vault-art'
import { LanguageToggle } from '@/components/ui/language-toggle'
import { UpgradePanel } from '@/components/upgrade/upgrade-panel'
import { useVaultUpgrade } from '@/hooks/use-vault-upgrade'
import type { UpgradeStep } from '@/hooks/use-vault-upgrade'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'

const screens: Record<
  UpgradeStep,
  {
    labelKey: TranslationKey
    titleKey: TranslationKey
    introKey: TranslationKey
    status: string
    shape: 'key' | 'fingerprint'
  }
> = {
  upgrade: {
    labelKey: 'upgrade.label',
    titleKey: 'upgrade.title.upgrade',
    introKey: 'upgrade.intro.upgrade',
    status: 'UPGRADE_AUTH',
    shape: 'fingerprint',
  },
  working: {
    labelKey: 'upgrade.labelStep1',
    titleKey: 'upgrade.title.working',
    introKey: 'upgrade.intro.working',
    status: 'UPGRADE_AUTH',
    shape: 'key',
  },
  confirm: {
    labelKey: 'upgrade.labelStep2',
    titleKey: 'upgrade.title.confirm',
    introKey: 'upgrade.intro.confirm',
    status: 'VERIFY_UPGRADE',
    shape: 'fingerprint',
  },
  verifying: {
    labelKey: 'upgrade.labelStep2',
    titleKey: 'upgrade.title.confirm',
    introKey: 'upgrade.intro.confirm',
    status: 'VERIFY_UPGRADE',
    shape: 'fingerprint',
  },
  done: {
    labelKey: 'upgrade.label',
    titleKey: 'upgrade.title.done',
    introKey: 'upgrade.intro.done',
    status: 'VAULT_ACCESS',
    shape: 'key',
  },
  failed: {
    labelKey: 'upgrade.label',
    titleKey: 'upgrade.title.failed',
    introKey: 'upgrade.intro.failed',
    status: 'UPGRADE_AUTH',
    shape: 'fingerprint',
  },
}

export const UpgradePage = () => {
  const { t } = useI18n()
  const upgrade = useVaultUpgrade()
  const content = screens[upgrade.step]
  return (
    <div data-screen="login" className="landing auth-page relative z-1">
      <header className="site-header site-width flex items-center justify-between">
        <Link to="/" className="brand">
          <span>[</span> LOCK-ROOM <span>]</span>
        </Link>
        <LanguageToggle compact />
      </header>
      <main className="auth-main">
        <section className="auth-panel">
          <p className="auth-label">[ {t(content.labelKey)} ]</p>
          <h1 aria-live="polite">{t(content.titleKey)}</h1>
          <p className="auth-intro">{t(content.introKey)}</p>
          <UpgradePanel upgrade={upgrade} />
        </section>
        <div className="auth-art">
          <VaultArt shape={content.shape} />
          <div aria-hidden="true" className="site-label">
            {content.shape === 'key'
              ? t('auth.register.caption')
              : t('auth.login.caption')}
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
