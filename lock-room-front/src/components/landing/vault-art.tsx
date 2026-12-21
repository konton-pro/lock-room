import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { animateVault } from './vault-motion'
import type { Shape } from './vault-geometry'

const setting = 'lock-room.motion'

function saveMotion(enabled: boolean) {
  try {
    sessionStorage.setItem(setting, enabled ? 'on' : 'off')
  } catch {
    // The control still works when browser storage is unavailable.
  }
}

function initialMotion() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const saved = sessionStorage.getItem(setting)
    return saved === null ? !reduced : saved === 'on'
  } catch {
    return !reduced
  }
}

export function VaultArt({
  shape = 'fingerprint',
  paused = false,
  animate = animateVault,
  className = 'vault-art',
}: {
  shape?: Shape
  paused?: boolean
  animate?: typeof animateVault
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const animation = useRef<ReturnType<typeof animateVault> | null>(null)
  const [enabled, setEnabled] = useState<boolean | null>(null)

  useEffect(() => {
    setEnabled(initialMotion())
  }, [])

  useEffect(() => {
    if (!ref.current) return
    const scene = animate(ref.current, shape)
    animation.current = scene
    return () => {
      animation.current = null
      scene.destroy()
    }
  }, [shape, animate])
  useEffect(() => {
    animation.current?.setPaused(paused || !enabled)
  }, [shape, paused, enabled, animate])

  return (
    <div className={className} ref={ref}>
      <i />
      <i />
      <i />
      <i />
      {enabled !== null && (
        <button
          className="motion-toggle"
          type="button"
          aria-label={enabled ? 'Pause 3D animation' : 'Play 3D animation'}
          onClick={() => {
            saveMotion(!enabled)
            setEnabled(!enabled)
          }}
        >
          {enabled ? <Pause size={12} /> : <Play size={12} />}
          {enabled ? '3D' : 'Play 3D'}
        </button>
      )}
    </div>
  )
}
