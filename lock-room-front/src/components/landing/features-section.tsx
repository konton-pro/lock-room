import { useEffect, useState } from 'react'
import { MotionToggle, SectionIndex } from './site-elements'
import { useSectionMotion } from './use-section-motion'

// Sample each illustration on a monospace character grid, with two units per row.
function ascii(symbol: (x: number, y: number) => string) {
  return Array.from({ length: 23 }, (_, row) =>
    Array.from({ length: 69 }, (_cell, col) =>
      symbol(col - 34, row * 2 - 22),
    ).join(''),
  ).join('\n')
}

// Animate one icon at a time, redrawing characters on the same 69 × 23 grid.
const FRAMES = 32
const ease = (t: number) => Math.sin(Math.PI * t) ** 2

function eye(t: number) {
  const glance = 7 * ease(Math.min(1, t / 0.7))
  const blink = ease(Math.max(0, Math.min(1, (t - 0.7) / 0.25)))
  return ascii((x, y) => {
    const edge = (17 - 16 * blink) * Math.cos(x / 21) - Math.abs(y)
    if (edge < 0) return ' '
    if (edge < 2) return '#'
    const radius = Math.hypot(x - glance, y)
    if (radius < 6) return '@'
    if (radius < 11) return ':'
    if (radius < 13) return '%'
    return (x + y) % 4 === 0 ? '.' : ' '
  })
}

function layers(t: number) {
  const spread = ease(t)
  const gap = 9 + 3 * spread
  const offsets = [-gap, 0, gap]
  return ascii((x, y) => {
    for (const offset of offsets) {
      const distance =
        Math.abs(x) + (2.4 + 0.65 * spread) * Math.abs(y - offset)
      if (distance < 28) {
        if (distance > 23) return '#'
        if (Math.abs(y - (t * 54 - 27)) < 1.5) return '+'
        return x % 3 === 0 ? ':' : '.'
      }
    }
    return ' '
  })
}

function key(t: number) {
  // Tilt toward the horizontal so the teeth stay inside the grid.
  const angle = Math.PI / 6 - 0.19 * ease(t)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return ascii((x, y) => {
    const u = x * c - y * s
    const v = x * s + y * c
    const ring = Math.hypot(u - 14, v)
    if (ring < 7) return ' '
    const glint = Math.abs(u - (t * 68 - 34)) < 2
    if (ring < 13) return glint ? '@' : ring > 11 ? '#' : '+'
    if (u < -28 || u > 4) return ' '
    if (Math.abs(v) < 3) return glint ? '@' : v < 0 ? '#' : '+'
    if (v > 0 && v < 9 && (u < -23 || Math.abs(u + 16) < 2.5)) return '#'
    return ' '
  })
}

const FEATURES = [
  {
    art: eye,
    title: 'Zero knowledge',
    description:
      'Your vault key stays on your device. The server stores your entries without being able to read them.',
  },
  {
    art: layers,
    title: 'Double encryption',
    description:
      'Your browser encrypts each entry. The server adds a second layer with a separate key before storage.',
  },
  {
    art: key,
    title: 'Account recovery',
    description:
      'Forgot your password? Use your personal recovery key to regain access to your vault.',
  },
].map((feature) => ({ ...feature, still: feature.art(0) }))

export function FeaturesSection() {
  const motion = useSectionMotion('on')
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!motion.running) return
    const timer = window.setInterval(() => {
      setFrame((value) => (value + 1) % (FEATURES.length * FRAMES))
    }, 75)
    return () => window.clearInterval(timer)
  }, [motion.running])
  const current = Math.floor(frame / FRAMES)
  const t = (frame % FRAMES) / FRAMES
  return (
    <section
      id="features"
      className="site-width site-section"
      aria-label="Vault features"
    >
      <div className="section-meta">
        <span>[ Features ]</span>
        <MotionToggle
          subject="feature icon"
          enabled={motion.enabled}
          onToggle={motion.toggle}
        />
        <SectionIndex number={2} />
      </div>
      <div className="feature-grid grid md:grid-cols-3" ref={motion.ref}>
        {FEATURES.map(({ art, still, title, description }, index) => (
          <article key={title}>
            <pre aria-hidden="true">
              {motion.running && index === current ? art(t) : still}
            </pre>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
