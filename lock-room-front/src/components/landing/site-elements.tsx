import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

export const ClientStatus = () => (
  <div className="flex items-center">
    <span aria-hidden="true">&gt;_</span> CLIENT_SIDE
    <span className="status-cipher">AES-256-GCM</span>
    <span className="terminal-cursor" aria-hidden="true" />
  </div>
)

export const CreateVaultLink = () => (
  <Link to="/register" className="site-button primary">
    Create vault <ArrowRight size={20} />
  </Link>
)

export const SectionIndex = ({ number }: { number: number }) => (
  <span aria-hidden="true" className="section-index">
    0{number} — 04
  </span>
)
