import { ArrowDown } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { VaultArt } from './vault-art'
import { ClientStatus, CreateVaultLink, SectionIndex } from './site-elements'

export function HeroSection() {
  const { t } = useI18n()
  return (
    <section className="vault-hero" aria-label="Lock Room">
      <div className="hero-content flex flex-col items-center justify-center">
        <p className="site-label">{t('landing.hero.label')}</p>
        <div className="stage site-width">
          <h1>
            <span>
              {t('landing.hero.line1a')} <br />
              {t('landing.hero.line1b')}
            </span>{' '}
            <span>
              {t('landing.hero.line2a')} <br />
              {t('landing.hero.line2b')}
            </span>
          </h1>
          <VaultArt />
        </div>
        <p className="hero-copy">
          {t('landing.hero.copy1')} <br />
          {t('landing.hero.copy2')}
        </p>
        <div className="site-actions">
          <CreateVaultLink />
          <a href="#architecture" className="site-link">
            {t('landing.hero.howItWorks')} <ArrowDown size={17} />
          </a>
        </div>
      </div>
      <div className="hero-status site-width flex items-center justify-between">
        <ClientStatus />
        <SectionIndex number={1} />
      </div>
    </section>
  )
}
