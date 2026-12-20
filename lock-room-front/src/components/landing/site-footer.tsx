import { ArrowUp, ArrowUpRight } from 'lucide-react'

export const SiteFooter = () => (
  <footer className="site-footer site-width flex flex-wrap items-center justify-between gap-5">
    <span>© {new Date().getFullYear()} [ LOCK-ROOM ]</span>
    <div className="flex flex-wrap items-center gap-6">
      <a href="https://lockroom.api.konton.pro">
        API docs <ArrowUpRight size={14} />
      </a>
      <a href="https://github.com/konton-pro/lock-room">
        GitHub <ArrowUpRight size={14} />
      </a>
      <a href="#top" aria-label="Back to top">
        <ArrowUp size={17} />
      </a>
    </div>
  </footer>
)
