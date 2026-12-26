import { useId } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '@/lib/i18n'

export function SecuritySection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section className="security-section" aria-labelledby={titleId}>
      <div className="security-section-intro">
        <h2 id={titleId}>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="security-list">{children}</div>
    </section>
  )
}

/** One setting: what it is, its state, and its action. Forms open below. */
export function SecurityRow({
  icon: Icon,
  title,
  enabled,
  enabledLabels,
  description,
  note,
  action,
  children,
}: {
  icon: LucideIcon
  title: string
  /** Leave out for settings that cannot be turned on or off. */
  enabled?: boolean
  enabledLabels?: { on: string; off: string }
  description: string
  note?: string
  action?: ReactNode
  children?: ReactNode
}) {
  const { t } = useI18n()
  return (
    <div className="security-row">
      <Icon className="security-row-icon" aria-hidden="true" />
      <div className="security-row-text">
        <div className="security-row-title">
          <h3>{title}</h3>
          {enabled !== undefined && (
            <span className={enabled ? 'pin-badge active' : 'pin-badge'}>
              <span className="pin-badge-dot" aria-hidden="true" />
              {enabled
                ? (enabledLabels?.on ?? t('pin.enabled'))
                : (enabledLabels?.off ?? t('pin.disabled'))}
            </span>
          )}
        </div>
        <p>{description}</p>
        {note && <p>{note}</p>}
      </div>
      <div className="security-row-action">{action}</div>
      <div className="security-row-body">{children}</div>
    </div>
  )
}
