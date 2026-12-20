import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { ScrambleText } from '@/components/ui/scramble-text'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)

  return (
    <header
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
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-controls="site-nav"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav id="site-nav" aria-label="Main" className={open ? 'is-open' : ''}>
        {['Features', 'Architecture', 'Security'].map((label) => (
          <a
            key={label}
            aria-label={label}
            href={`#${label.toLowerCase()}`}
            onClick={close}
          >
            <ScrambleText duration={300}>{label}</ScrambleText>
          </a>
        ))}
        <Link to="/generator" aria-label="Generator" onClick={close}>
          <ScrambleText duration={300}>Generator</ScrambleText>
        </Link>
      </nav>
      <Link to="/login" className="site-button">
        Access vault <ArrowUpRight size={19} />
      </Link>
    </header>
  )
}
