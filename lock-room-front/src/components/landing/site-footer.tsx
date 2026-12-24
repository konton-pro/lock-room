import { Link } from '@tanstack/react-router'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

export function SiteFooter() {
  const { t } = useI18n()
  return (
    <footer className="site-footer site-width flex flex-wrap items-center justify-between gap-5">
      <span>© {new Date().getFullYear()} [ LOCK-ROOM ]</span>
      <div className="flex flex-wrap items-center gap-6">
        <Link to="/generator">
          {t('landing.footer.generator')} <ArrowUpRight size={14} />
        </Link>
        <a href="https://lockroom.api.konton.pro">
          {t('landing.footer.apiDocs')} <ArrowUpRight size={14} />
        </a>
        <a href="https://github.com/konton-pro/lock-room">
          GitHub <ArrowUpRight size={14} />
        </a>
        <a href="#top" aria-label={t('landing.footer.backToTop')}>
          <ArrowUp size={17} />
        </a>
      </div>
    </footer>
  )
}
