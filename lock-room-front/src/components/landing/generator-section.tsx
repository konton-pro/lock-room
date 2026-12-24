import { GeneratorPanel } from '@/components/generator/generator-panel'
import { useI18n } from '@/lib/i18n'
import { SectionIndex } from './site-elements'
import '../generator/generator.css'

export function GeneratorSection() {
  const { t } = useI18n()
  return (
    <section
      id="generator"
      className="site-width site-section"
      aria-labelledby="generator-heading"
    >
      <div className="section-meta">
        <span>[ {t('landing.gen.tag')} ]</span>
        <SectionIndex number={5} />
      </div>
      <div className="tool-intro">
        <h2 id="generator-heading">{t('landing.gen.title')}</h2>
        <p>
          {t('landing.gen.intro1')} <br />
          {t('landing.gen.intro2')}
        </p>
      </div>
      <GeneratorPanel standalone rememberOptions={false} />
    </section>
  )
}
