import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  LockKeyhole,
  Plus,
  RotateCcw,
  Wifi,
} from 'lucide-react'
import { MotionToggle, SectionIndex } from './site-elements'
import { useSectionMotion } from './use-section-motion'
import { EncryptionLayers } from './encryption-layers'

const STEPS = [
  {
    title: 'Unlock your vault',
    description:
      'Your browser uses your master password to unlock the vault key. Select Encrypt to see what happens when you save a Wi-Fi password.',
    action: 'Encrypt',
    layer: 'entry',
  },
  {
    title: 'Encrypt on your device',
    description:
      'Your browser uses the vault key to encrypt both “Studio Wi-Fi” and its password. The server receives the encrypted entry.',
    action: 'Store',
    layer: 'browser',
    sample: 'k8Sx2Qv4Lw9cT6Pr',
  },
  {
    title: 'Add a second layer',
    description:
      'The server encrypts the entry again with a separate key. The database stores both layers together.',
    action: 'Open',
    layer: 'server',
    sample: 'w2F9bN7rZs3mX6Da',
  },
  {
    title: 'Open it again',
    description:
      'The server removes its layer and sends the encrypted entry back. Your browser uses your vault key to reveal the original Wi-Fi password.',
    action: 'Replay',
    layer: 'entry',
  },
] as const

export function ArchitectureSection() {
  const [active, setActive] = useState(0)
  const motion = useSectionMotion()
  const step = STEPS[active]
  const encrypted = 'sample' in step
  const SampleIcon = encrypted ? LockKeyhole : Wifi
  const ActionIcon = active === STEPS.length - 1 ? RotateCcw : ArrowRight

  return (
    <section
      id="architecture"
      data-motion={motion.running}
      aria-labelledby="architecture-heading"
      className="site-width site-section two-columns"
    >
      <div className="section-meta">
        <span>[ Architecture ]</span>
        <SectionIndex number={4} />
      </div>
      <h2 id="architecture-heading">How it works.</h2>
      <div className="protocol-steps">
        <ol>
          {STEPS.map(({ title, description }, i) => {
            const selected = active === i
            return (
              <li className="protocol-step" key={title}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={selected}
                    aria-disabled={selected}
                    aria-controls={`step-${i}`}
                    onClick={() => setActive(i)}
                  >
                    <span aria-hidden="true">0{i + 1}</span>
                    {title}
                    <ArrowUpRight aria-hidden="true" size={20} />
                  </button>
                </h3>
                <p hidden={!selected} id={`step-${i}`}>
                  {description}
                </p>
              </li>
            )
          })}
        </ol>
        <details className="protocol-recovery">
          <summary>
            <Plus aria-hidden="true" size={15} />
            Forgot your master password?
          </summary>
          <p>
            Use the recovery key you saved at sign-up to unlock a backup of your
            vault key in your browser. Keep it somewhere safe, separate from
            your vault.
          </p>
        </details>
      </div>
      <figure className="protocol-demo">
        <div className="layer-stage" ref={motion.ref}>
          <EncryptionLayers layer={step.layer} />
          <MotionToggle
            subject="diagram"
            enabled={motion.enabled}
            onToggle={motion.toggle}
          />
        </div>
        <figcaption>
          <SampleIcon size={22} aria-hidden="true" />
          <div aria-live="polite" aria-atomic="true">
            <span className="sr-only">
              Step {active + 1}. {step.title}. {step.description}
            </span>
            <span className="sample-label">
              Sample / {encrypted ? step.layer : 'Studio Wi-Fi'}
            </span>
            <code key={active}>
              {encrypted ? step.sample : 'maple-river-42'}
            </code>
          </div>
          <button
            type="button"
            onClick={() => setActive((active + 1) % STEPS.length)}
          >
            {step.action} <ActionIcon size={16} aria-hidden="true" />
          </button>
        </figcaption>
      </figure>
    </section>
  )
}
