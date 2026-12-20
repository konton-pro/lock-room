import { ArrowUpRight } from 'lucide-react'
import { SectionIndex } from './site-elements'

const SPECS = [
  ['Cipher', 'AES-256-GCM'],
  ['Key derivation', 'PBKDF2-SHA256'],
  ['Iterations', '600,000'],
  ['IV length', '96 bits'],
  ['Authentication tag', '128 bits'],
  ['Encryption layers', 'Browser + server'],
]

export const SecuritySection = () => (
  <section id="security" className="site-width site-section two-columns">
    <div>
      <div className="section-meta">
        <span>[ Security ]</span>
        <SectionIndex number={4} />
      </div>
      <h2>Vault specs.</h2>
      <a
        className="site-link source-link"
        href="https://github.com/konton-pro/lock-room"
      >
        View source on GitHub <ArrowUpRight size={16} />
      </a>
    </div>
    <dl>
      {SPECS.map(([label, value]) => (
        <div className="flex justify-between gap-3" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </section>
)
