import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { CreateVaultLink } from './site-elements'

export const CtaSection = () => (
  <section className="site-cta flex flex-col items-center text-center">
    <p className="site-label">[ LOCK-ROOM ]</p>
    <h2>Keep your secrets yours.</h2>
    <div className="site-actions">
      <CreateVaultLink />
      <Link to="/login" className="site-link">
        Access vault <ArrowUpRight size={17} />
      </Link>
    </div>
  </section>
)
