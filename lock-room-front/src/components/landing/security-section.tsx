import { useState } from 'react'
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Monitor,
  Plus,
  Server,
} from 'lucide-react'
import { SectionIndex } from './site-elements'

const SPECS = [
  ['Entry encryption', 'AES-256-GCM'],
  ['Encryption layers', 'Browser + server'],
  ['IV length', '96 bits'],
  ['Authentication tag', '128 bits'],
  ['Sign-in for new and upgraded accounts', 'OPAQUE'],
  ['Vault key wrapping with OPAQUE', 'HKDF-SHA256 + AES-256-GCM'],
  ['Recovery key verification', 'SHA-256 hash'],
  ['Session metadata', 'IP subnet and user agent hash'],
  ['Legacy key derivation', 'PBKDF2-SHA256 · 600,000 iterations'],
]

const SAMPLE = [
  { field: 'Account email', value: 'alex@example.com' },
  { field: 'Entry ID', value: 'VT-205A' },
  { field: 'Created', value: 'Jun 16, 2025' },
  { field: 'Title', value: 'Studio Wi-Fi', encrypted: 'u9Qm4Bv6kX2s…' },
  { field: 'Content', value: 'maple-river-42', encrypted: 'k8Sx2Qv4Lw9c…' },
]

function PrivacyExample() {
  const [server, setServer] = useState(true)
  return (
    <figure className="privacy-example">
      <div
        className="privacy-switch"
        role="group"
        aria-label="View sample data"
      >
        <button
          type="button"
          aria-pressed={!server}
          onClick={() => setServer(false)}
        >
          <Monitor size={18} aria-hidden="true" /> Your browser
        </button>
        <button
          type="button"
          aria-pressed={server}
          onClick={() => setServer(true)}
        >
          <Server size={18} aria-hidden="true" /> Our server
        </button>
      </div>
      <dl>
        {SAMPLE.map(({ field, value, encrypted }) => (
          <div key={field}>
            <dt>{field}</dt>
            <dd>
              {server && encrypted ? (
                <>
                  <LockKeyhole size={15} aria-hidden="true" />
                  <span className="sr-only">Encrypted</span>
                  <code aria-hidden="true">{encrypted}</code>
                </>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>
      <figcaption>
        <span>[ Sample ]</span>
        <span aria-live="polite">
          {server
            ? 'The server receives the title and content encrypted.'
            : 'Your browser shows the entry after you unlock the vault.'}
        </span>
      </figcaption>
    </figure>
  )
}

export const SecuritySection = () => (
  <section
    id="security"
    aria-labelledby="security-heading"
    className="site-width site-section"
  >
    <div className="section-meta">
      <span>[ Security ]</span>
      <SectionIndex number={6} />
    </div>
    <div className="privacy-overview">
      <div>
        <h2 id="security-heading">
          What we can see. <br />
          What we can’t.
        </h2>
        <div className="privacy-note">
          <Eye aria-hidden="true" />
          <div>
            <h3>Visible to Lock Room</h3>
            <p>
              We store your name and email. We can also see how many entries you
              have and when you add or update them.
            </p>
          </div>
        </div>
        <div className="privacy-note">
          <EyeOff aria-hidden="true" />
          <div>
            <h3>Encrypted on your device</h3>
            <p>
              Your browser encrypts each title, icon and secret before upload.
              We can’t read your passwords, API keys or notes from the stored
              data alone.
            </p>
          </div>
        </div>
      </div>
      <PrivacyExample />
    </div>
    <div className="privacy-note sign-in-note">
      <KeyRound aria-hidden="true" />
      <div>
        <h3>What about my master password?</h3>
        <p>
          New and upgraded accounts use OPAQUE to sign in without sending your
          master password to the server. Older accounts still send it during
          sign-in until you upgrade.
        </p>
      </div>
    </div>
    <div className="security-links">
      <details>
        <summary>
          <Plus size={18} aria-hidden="true" /> Vault specs
        </summary>
        <dl>
          {SPECS.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </details>
      <a className="site-link" href="https://github.com/konton-pro/lock-room">
        View source on GitHub <ArrowUpRight size={16} />
      </a>
    </div>
  </section>
)
