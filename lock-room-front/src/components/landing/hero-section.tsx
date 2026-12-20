import { ArrowDown } from 'lucide-react'
import { VaultArt } from './vault-art'
import { ClientStatus, CreateVaultLink, SectionIndex } from './site-elements'

export const HeroSection = () => (
  <section className="vault-hero" aria-label="Lock Room">
    <div className="hero-content flex flex-col items-center justify-center">
      <p className="site-label">Zero-knowledge password vault</p>
      <div className="stage site-width">
        <h1>
          <span>
            Your <br />
            secrets.
          </span>{' '}
          <span>
            Your <br />
            keys.
          </span>
        </h1>
        <VaultArt />
      </div>
      <p className="hero-copy">
        Store passwords, API keys, and notes in one private vault. <br />
        Everything is encrypted on your device.
      </p>
      <div className="site-actions">
        <CreateVaultLink />
        <a href="#architecture" className="site-link">
          How it works <ArrowDown size={17} />
        </a>
      </div>
    </div>
    <div className="hero-status site-width flex items-center justify-between">
      <ClientStatus />
      <SectionIndex number={1} />
    </div>
  </section>
)
