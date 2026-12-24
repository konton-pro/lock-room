import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { CreateVaultLink } from './site-elements'

export function CtaSection() {
  const { t } = useI18n()
  return (
    <section className="site-cta flex flex-col items-center text-center">
      <p className="site-label">[ LOCK-ROOM ]</p>
      <h2>{t('landing.cta.title')}</h2>
      <div className="site-actions">
        <CreateVaultLink />
        <Link to="/login" className="site-link">
          {t('landing.nav.accessVault')} <ArrowUpRight size={17} />
        </Link>
      </div>
    </section>
  )
}
