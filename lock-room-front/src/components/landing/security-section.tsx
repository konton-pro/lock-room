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
import { formatDate } from '@/components/dashboard/dashboard-utils'
import { useI18n } from '@/lib/i18n'
import { SectionIndex } from './site-elements'

const SPECS = [
  ['landing.sec.spec.0.label', 'landing.sec.spec.0.value'],
  ['landing.sec.spec.1.label', 'landing.sec.spec.1.value'],
  ['landing.sec.spec.2.label', 'landing.sec.spec.2.value'],
  ['landing.sec.spec.3.label', 'landing.sec.spec.3.value'],
  ['landing.sec.spec.4.label', 'landing.sec.spec.4.value'],
  ['landing.sec.spec.5.label', 'landing.sec.spec.5.value'],
  ['landing.sec.spec.6.label', 'landing.sec.spec.6.value'],
  ['landing.sec.spec.7.label', 'landing.sec.spec.7.value'],
  ['landing.sec.spec.8.label', 'landing.sec.spec.8.value'],
] as const

const SAMPLE = [
  { fieldKey: 'landing.sec.field.email', value: 'alex@example.com' },
  { fieldKey: 'landing.sec.field.entryId', value: 'VT-205A' },
  { fieldKey: 'landing.sec.field.created', createdAt: '2025-06-16T10:00:00' },
  {
    fieldKey: 'landing.sec.field.title',
    value: 'Studio Wi-Fi',
    encrypted: 'u9Qm4Bv6kX2s…',
  },
  {
    fieldKey: 'landing.sec.field.content',
    value: 'maple-river-42',
    encrypted: 'k8Sx2Qv4Lw9c…',
  },
] as const

function PrivacyExample() {
  const { locale, t } = useI18n()
  const [server, setServer] = useState(true)
  return (
    <figure className="privacy-example">
      <div
        className="privacy-switch"
        role="group"
        aria-label={t('landing.sec.switchAria')}
      >
        <button
          type="button"
          aria-pressed={!server}
          onClick={() => setServer(false)}
        >
          <Monitor size={18} aria-hidden="true" />{' '}
          {t('landing.sec.yourBrowser')}
        </button>
        <button
          type="button"
          aria-pressed={server}
          onClick={() => setServer(true)}
        >
          <Server size={18} aria-hidden="true" /> {t('landing.sec.ourServer')}
        </button>
      </div>
      <dl>
        {SAMPLE.map((item) => {
          const encrypted = 'encrypted' in item ? item.encrypted : undefined
          const value =
            'createdAt' in item
              ? formatDate(item.createdAt, locale)
              : item.value
          return (
            <div key={item.fieldKey}>
              <dt>{t(item.fieldKey)}</dt>
              <dd>
                {server && encrypted ? (
                  <>
                    <LockKeyhole size={15} aria-hidden="true" />
                    <span className="sr-only">
                      {t('landing.sec.encryptedSr')}
                    </span>
                    <code aria-hidden="true">{encrypted}</code>
                  </>
                ) : (
                  value
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      <figcaption>
        <span>[ {t('landing.sec.sampleTag')} ]</span>
        <span aria-live="polite">
          {server
            ? t('landing.sec.sampleServer')
            : t('landing.sec.sampleBrowser')}
        </span>
      </figcaption>
    </figure>
  )
}

export function SecuritySection() {
  const { t } = useI18n()
  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="site-width site-section"
    >
      <div className="section-meta">
        <span>[ {t('landing.sec.tag')} ]</span>
        <SectionIndex number={6} />
      </div>
      <div className="privacy-overview">
        <div>
          <h2 id="security-heading">
            {t('landing.sec.title1')} <br />
            {t('landing.sec.title2')}
          </h2>
          <div className="privacy-note">
            <Eye aria-hidden="true" />
            <div>
              <h3>{t('landing.sec.visibleTitle')}</h3>
              <p>{t('landing.sec.visibleDesc')}</p>
            </div>
          </div>
          <div className="privacy-note">
            <EyeOff aria-hidden="true" />
            <div>
              <h3>{t('landing.sec.encryptedTitle')}</h3>
              <p>{t('landing.sec.encryptedDesc')}</p>
            </div>
          </div>
        </div>
        <PrivacyExample />
      </div>
      <div className="privacy-note sign-in-note">
        <KeyRound aria-hidden="true" />
        <div>
          <h3>{t('landing.sec.masterTitle')}</h3>
          <p>{t('landing.sec.masterDesc')}</p>
        </div>
      </div>
      <div className="security-links">
        <details>
          <summary>
            <Plus size={18} aria-hidden="true" /> {t('landing.sec.specs')}
          </summary>
          <dl>
            {SPECS.map(([labelKey, valueKey]) => (
              <div key={labelKey}>
                <dt>{t(labelKey)}</dt>
                <dd>{t(valueKey)}</dd>
              </div>
            ))}
          </dl>
        </details>
        <a className="site-link" href="https://github.com/konton-pro/lock-room">
          {t('landing.sec.viewSource')} <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  )
}
