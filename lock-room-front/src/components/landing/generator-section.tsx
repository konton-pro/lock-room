import { GeneratorPanel } from '@/components/generator/generator-panel'
import { SectionIndex } from './site-elements'
import '../generator/generator.css'

export function GeneratorSection() {
  return (
    <section
      id="generator"
      className="site-width site-section"
      aria-labelledby="generator-heading"
    >
      <div className="section-meta">
        <span>[ Password generator ]</span>
        <SectionIndex number={5} />
      </div>
      <div className="tool-intro">
        <h2 id="generator-heading">Generate a password.</h2>
        <p>
          Your browser generates the password locally. <br />
          Lock Room never sends or saves it.
        </p>
      </div>
      <GeneratorPanel standalone rememberOptions={false} />
    </section>
  )
}
