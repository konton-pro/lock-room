import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  LockKeyhole,
  Plus,
  RotateCcw,
  Wifi,
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { MotionToggle, SectionIndex } from './site-elements'
import { useSectionMotion } from './use-section-motion'
import { EncryptionLayers } from './encryption-layers'

const STEPS = [
  {
    titleKey: 'landing.arch.0.title',
    descKey: 'landing.arch.0.desc',
    actionKey: 'landing.arch.0.action',
    layer: 'entry',
  },
  {
    titleKey: 'landing.arch.1.title',
    descKey: 'landing.arch.1.desc',
    actionKey: 'landing.arch.1.action',
    layer: 'browser',
    sample: 'k8Sx2Qv4Lw9cT6Pr',
  },
  {
    titleKey: 'landing.arch.2.title',
    descKey: 'landing.arch.2.desc',
    actionKey: 'landing.arch.2.action',
    layer: 'server',
    sample: 'w2F9bN7rZs3mX6Da',
  },
  {
    titleKey: 'landing.arch.3.title',
    descKey: 'landing.arch.3.desc',
    actionKey: 'landing.arch.3.action',
    layer: 'entry',
  },
] as const

export function ArchitectureSection() {
  const { t } = useI18n()
  const [active, setActive] = useState(0)
  const motion = useSectionMotion()
  const step = STEPS[active]
  const encrypted = 'sample' in step
  const SampleIcon = encrypted ? LockKeyhole : Wifi
  const ActionIcon = active === STEPS.length - 1 ? RotateCcw : ArrowRight
  const layerTarget =
    step.layer === 'browser'
      ? t('landing.arch.layer.browser').toLowerCase()
      : step.layer === 'server'
        ? t('landing.arch.layer.server').toLowerCase()
        : 'Studio Wi-Fi'

  return (
    <section
      id="architecture"
      data-motion={motion.running}
      aria-labelledby="architecture-heading"
      className="site-width site-section two-columns"
    >
      <div className="section-meta">
        <span>[ {t('landing.arch.tag')} ]</span>
        <SectionIndex number={4} />
      </div>
      <h2 id="architecture-heading">{t('landing.arch.title')}</h2>
      <div className="protocol-steps">
        <ol>
          {STEPS.map(({ titleKey, descKey }, i) => {
            const selected = active === i
            return (
              <li className="protocol-step" key={titleKey}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={selected}
                    aria-disabled={selected}
                    aria-controls={`step-${i}`}
                    onClick={() => setActive(i)}
                  >
                    <span aria-hidden="true">0{i + 1}</span>
                    {t(titleKey)}
                    <ArrowUpRight aria-hidden="true" size={20} />
                  </button>
                </h3>
                <p hidden={!selected} id={`step-${i}`}>
                  {t(descKey)}
                </p>
              </li>
            )
          })}
        </ol>
        <details className="protocol-recovery">
          <summary>
            <Plus aria-hidden="true" size={15} />
            {t('landing.arch.forgotSummary')}
          </summary>
          <p>{t('landing.arch.forgotBody')}</p>
        </details>
      </div>
      <figure className="protocol-demo">
        <div className="layer-stage" ref={motion.ref}>
          <EncryptionLayers layer={step.layer} />
          <MotionToggle
            subject={t('landing.arch.subject')}
            enabled={motion.enabled}
            onToggle={motion.toggle}
          />
        </div>
        <figcaption>
          <SampleIcon size={22} aria-hidden="true" />
          <div aria-live="polite" aria-atomic="true">
            <span className="sr-only">
              {t('landing.arch.stepSr', {
                step: active + 1,
                title: t(step.titleKey),
                desc: t(step.descKey),
              })}
            </span>
            <span className="sample-label">
              {t('landing.arch.sampleLabel', { target: layerTarget })}
            </span>
            <code key={active}>
              {encrypted ? step.sample : 'maple-river-42'}
            </code>
          </div>
          <button
            type="button"
            onClick={() => setActive((active + 1) % STEPS.length)}
          >
            {t(step.actionKey)} <ActionIcon size={16} aria-hidden="true" />
          </button>
        </figcaption>
      </figure>
    </section>
  )
}
