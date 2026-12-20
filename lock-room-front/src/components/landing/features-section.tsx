import { SectionIndex } from './site-elements'

// Sample each illustration on a monospace character grid, with two units per row.
function ascii(symbol: (x: number, y: number) => string) {
  return Array.from({ length: 23 }, (_, row) =>
    Array.from({ length: 69 }, (_cell, col) =>
      symbol(col - 34, row * 2 - 22),
    ).join(''),
  ).join('\n')
}

const FEATURES = [
  {
    art: ascii((x, y) => {
      const edge = 17 * Math.cos(x / 21) - Math.abs(y)
      const radius = Math.hypot(x, y)
      if (edge < 0) return ' '
      if (edge < 2) return '#'
      if (radius < 6) return '@'
      if (radius < 11) return ':'
      if (radius < 13) return '%'
      return (x + y) % 4 === 0 ? '.' : ' '
    }),
    title: 'Zero knowledge',
    description:
      'Your vault key stays on your device. The server stores your entries without being able to read them.',
  },
  {
    art: ascii((x, y) => {
      for (const offset of [-9, 0, 9]) {
        const distance = Math.abs(x) + 2.4 * Math.abs(y - offset)
        if (distance < 28) return distance > 23 ? '#' : x % 3 === 0 ? ':' : '.'
      }
      return ' '
    }),
    title: 'Double encryption',
    description:
      'Your browser encrypts each entry. The server adds a second layer with a separate key before storage.',
  },
  {
    art: ascii((x, y) => {
      const u = x * 0.86 - y * 0.5
      const v = x * 0.5 + y * 0.86
      const ring = Math.hypot(u - 14, v)
      if (ring < 7) return ' '
      if (ring < 13) return ring > 11 ? '#' : '+'
      if (u < -28 || u > 4) return ' '
      if (Math.abs(v) < 3) return v < 0 ? '#' : '+'
      if (v > 0 && v < 9 && (u < -23 || Math.abs(u + 16) < 2.5)) return '#'
      return ' '
    }),
    title: 'Account recovery',
    description:
      'Forgot your password? Use your personal recovery key to regain access to your vault.',
  },
]

export const FeaturesSection = () => (
  <section
    id="features"
    className="site-width site-section"
    aria-label="Vault features"
  >
    <div className="section-meta">
      <span>[ Features ]</span>
      <SectionIndex number={2} />
    </div>
    <div className="feature-grid grid md:grid-cols-3">
      {FEATURES.map(({ art, title, description }) => (
        <article key={title}>
          <pre aria-hidden="true">{art}</pre>
          <h2>{title}</h2>
          <p>{description}</p>
        </article>
      ))}
    </div>
  </section>
)
