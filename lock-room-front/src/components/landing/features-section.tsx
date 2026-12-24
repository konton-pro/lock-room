import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n'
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

const FEATURES = (
  [
    {
      art: eye,
      titleKey: 'landing.features.0.title',
      descKey: 'landing.features.0.desc',
    },
    {
      art: layers,
      titleKey: 'landing.features.1.title',
      descKey: 'landing.features.1.desc',
    },
    {
      art: key,
      titleKey: 'landing.features.2.title',
      descKey: 'landing.features.2.desc',
    },
  ] as const
).map((feature) => ({ ...feature, still: feature.art(0) }))

export function FeaturesSection() {
  const { t } = useI18n()
  const motion = useSectionMotion()
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (!motion.running) return
    const timer = window.setInterval(() => {
      setFrame((value) => (value + 1) % (FEATURES.length * FRAMES))
    }, 75)
    return () => window.clearInterval(timer)
  }, [motion.running])
  const current = Math.floor(frame / FRAMES)
  const tFrame = (frame % FRAMES) / FRAMES
  return (
    <section
      id="features"
      className="site-width site-section"
      aria-label={t('landing.features.aria')}
    >
      <div className="section-meta">
        <span>[ {t('landing.features.tag')} ]</span>
        <MotionToggle
          subject={t('landing.features.subject')}
          enabled={motion.enabled}
          onToggle={motion.toggle}
        />
        <SectionIndex number={2} />
      </div>
      <div className="feature-grid grid md:grid-cols-3" ref={motion.ref}>
        {FEATURES.map(({ art, still, titleKey, descKey }, index) => (
          <article key={titleKey}>
            <pre aria-hidden="true">
              {motion.running && index === current ? art(tFrame) : still}
            </pre>
            <h2>{t(titleKey)}</h2>
            <p>{t(descKey)}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
