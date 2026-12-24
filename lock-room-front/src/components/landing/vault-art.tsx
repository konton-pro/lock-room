import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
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
  try {
    return sessionStorage.getItem(setting) !== 'off'
  } catch {
    return true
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
  const { t } = useI18n()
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
    <div
      className={className}
      ref={ref}
      data-motion={paused || enabled === false ? 'paused' : 'active'}
    >
      <i />
      <i />
      <i />
      <i />
      {enabled !== null && (
        <button
          className="motion-toggle"
          type="button"
          aria-label={t(
            enabled ? 'landing.vault3dPause' : 'landing.vault3dPlay',
          )}
          onClick={() => {
            saveMotion(!enabled)
            setEnabled(!enabled)
          }}
        >
          {enabled ? <Pause size={12} /> : <Play size={12} />}
          {enabled ? '3D' : t('landing.vault3dPlayLabel')}
        </button>
      )}
    </div>
  )
}
