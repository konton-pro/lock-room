import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { LanguageToggle } from '@/components/ui/language-toggle'
import { ScrambleText } from '@/components/ui/scramble-text'
import { useI18n } from '@/lib/i18n'

const sections = [
  { id: 'features', key: 'landing.nav.features' },
  { id: 'demo', key: 'landing.nav.demo' },
  { id: 'architecture', key: 'landing.nav.architecture' },
  { id: 'generator', key: 'landing.nav.generator' },
  { id: 'security', key: 'landing.nav.security' },
  { id: 'faq', key: 'landing.nav.faq' },
] as const

export function SiteHeader() {
  const { t } = useI18n()
  const header = useRef<HTMLElement>(null)
  const [active, setActive] = useState<string>()

  useEffect(() => {
    const targets = sections
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null)
      .reverse()

    function observe() {
      const top = header.current!.offsetHeight
      const available = Math.max(0, window.innerHeight - top)
      const bottom = Math.round(available - Math.min(available / 3, 300))
      const visible = new Set<Element>()

      // Prefer the last section to enter the upper third below the fixed header.
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target)
            else visible.delete(entry.target)
          }
          setActive(targets.find((target) => visible.has(target))?.id)
        },
        { rootMargin: `-${top}px 0px -${bottom}px 0px` },
      )
      targets.forEach((target) => observer.observe(target))
      return observer
    }
    let observer = observe()
    function resize() {
      observer.disconnect()
      observer = observe()
    }
    window.addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)

  return (
    <header
      ref={header}
      className="site-header site-width flex items-center justify-between"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          close()
          toggle.current?.focus()
        }
      }}
    >
      <Link to="/" className="brand" onClick={close}>
        <span>[</span> LOCK-ROOM <span>]</span>
      </Link>
      <button
        ref={toggle}
        type="button"
        className="menu-toggle"
        aria-label={
          open ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')
        }
        aria-controls="site-nav"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav
        id="site-nav"
        aria-label={t('landing.nav.mainAria')}
        className={open ? 'is-open' : ''}
      >
        {sections.map(({ id, key }) => {
          const label = t(key)
          return (
            <a
              key={id}
              aria-label={label}
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              onClick={close}
            >
              <ScrambleText key={label} duration={300}>
                {label}
              </ScrambleText>
            </a>
          )
        })}
      </nav>
      <div className="site-header-actions">
        <LanguageToggle compact />
        <Link to="/login" className="site-button">
          {t('landing.nav.accessVault')} <ArrowUpRight size={19} />
        </Link>
      </div>
    </header>
  )
}
