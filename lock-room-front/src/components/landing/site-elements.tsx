import { Link } from '@tanstack/react-router'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

export const ClientStatus = () => (
  <div className="flex items-center">
    <span aria-hidden="true">&gt;_</span> CLIENT_SIDE
    <span className="status-cipher">AES-256-GCM</span>
    <span className="terminal-cursor" aria-hidden="true" />
  </div>
)

export function CreateVaultLink() {
  const { t } = useI18n()
  return (
    <Link to="/register" className="site-button primary">
      {t('title.register')} <ArrowRight size={20} />
    </Link>
  )
}

export function MotionToggle({
  subject,
  enabled,
  onToggle,
}: {
  subject: string
  enabled: boolean
  onToggle: () => void
}) {
  const { t } = useI18n()
  return (
    <button
      className="motion-toggle"
      type="button"
      aria-label={t(enabled ? 'landing.motionPause' : 'landing.motionPlay', {
        subject,
      })}
      onClick={onToggle}
    >
      {enabled ? (
        <Pause size={11} aria-hidden="true" />
      ) : (
        <Play size={11} aria-hidden="true" />
      )}
      {t('landing.motion')}
    </button>
  )
}

export const SectionIndex = ({ number }: { number: number }) => (
  <span aria-hidden="true" className="section-index">
    0{number} — 07
  </span>
)
