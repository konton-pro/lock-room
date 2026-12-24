import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { VaultArt } from './vault-art'
import { SectionIndex } from './site-elements'

export function FaqSection() {
  const { t } = useI18n()
  const questions = [
    {
      id: 'forgot-password',
      question: t('landing.faq.0.q'),
      answer: (
        <>
          {t('landing.faq.0.a1')}
          <Link to="/recover">{t('landing.faq.0.link')}</Link>
          {t('landing.faq.0.a2')}
          <code>lock-room-recovery-key.txt</code>.
        </>
      ),
    },
    {
      id: 'lost-recovery',
      question: t('landing.faq.1.q'),
      answer: (
        <>
          {t('landing.faq.1.a1')}
          <strong>{t('landing.faq.1.strong')}</strong>
          {t('landing.faq.1.a2')}
        </>
      ),
    },
    {
      id: 'read-passwords',
      question: t('landing.faq.2.q'),
      answer: (
        <>
          {t('landing.faq.2.a1')}
          <a href="#security">{t('landing.faq.2.link')}</a>.
        </>
      ),
    },
    {
      id: 'another-device',
      question: t('landing.faq.3.q'),
      answer: t('landing.faq.3.a'),
    },
    {
      id: 'where-stored',
      question: t('landing.faq.4.q'),
      answer: t('landing.faq.4.a'),
    },
    {
      id: 'export-vault',
      question: t('landing.faq.5.q'),
      answer: t('landing.faq.5.a'),
    },
    {
      id: 'offline',
      question: t('landing.faq.6.q'),
      answer: t('landing.faq.6.a'),
    },
    {
      id: 'open-source',
      question: t('landing.faq.7.q'),
      answer: (
        <>
          {t('landing.faq.7.a1')}
          <a href="https://github.com/konton-pro/lock-room">
            {t('landing.faq.7.link')}
          </a>
          {t('landing.faq.7.a2')}
        </>
      ),
    },
  ]

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="site-width site-section two-columns"
    >
      <div className="section-meta">
        <span>[ {t('landing.faq.tag')} ]</span>
        <SectionIndex number={7} />
      </div>
      <div className="faq-intro">
        <h2 id="faq-heading">
          {t('landing.faq.title1')} <br />
          {t('landing.faq.title2')}
        </h2>
        <VaultArt shape="question" className="faq-art" />
      </div>
      <div className="faq-list">
        {questions.map(({ id, question, answer }, index) => (
          <details key={id} open={index === 0}>
            <summary>
              <span aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              {question}
              <Plus size={20} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
