import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { SectionIndex } from './site-elements'

const STEPS = [
  {
    title: 'Unlock your master key',
    description:
      'Your browser derives a key from your password using 600,000 rounds of PBKDF2. This key unlocks your vault’s master key locally.',
  },
  {
    title: 'Encrypt on your device',
    description:
      'When you save an entry, your browser encrypts its title and contents with your master key using AES-256-GCM.',
  },
  {
    title: 'Store a second layer',
    description:
      'The server wraps your encrypted data in another layer of encryption with a separate key before writing it to the database.',
  },
  {
    title: 'Recover access',
    description:
      'At sign-up, save the recovery key shown to you and keep it somewhere safe. If you forget your password, this key unlocks a backup of your master key in your browser.',
  },
]

export function ArchitectureSection() {
  const [active, setActive] = useState<number | null>(0)

  return (
    <section id="architecture" className="site-width site-section two-columns">
      <div>
        <div className="section-meta">
          <span>[ Architecture ]</span>
          <SectionIndex number={3} />
        </div>
        <h2>How it works.</h2>
      </div>
      <div>
        {STEPS.map(({ title, description }, i) => {
          const open = active === i
          const Icon = open ? Minus : Plus
          return (
            <div className="protocol-step" key={title}>
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`step-${i}`}
                  onClick={() => setActive(open ? null : i)}
                >
                  <span aria-hidden="true">0{i + 1}</span>
                  {title}
                  <Icon size={18} className="ml-auto" />
                </button>
              </h3>
              <p hidden={!open} id={`step-${i}`}>
                {description}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
