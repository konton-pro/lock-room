import {
  CreditCard,
  FileText,
  Figma,
  KeyRound,
  LockKeyhole,
  Mail,
  Terminal,
  Wifi,
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { iconLabels, resolveIcon } from '@/lib/vault-header'
import type { VaultHeader, VaultIcon } from '@/lib/vault-header'

const iconLabelKeys: Record<VaultIcon, TranslationKey> = {
  auto: 'icons.auto',
  lock: 'icons.lock',
  key: 'icons.key',
  note: 'icons.note',
  mail: 'icons.mail',
  card: 'icons.card',
  github: 'icons.github',
  stripe: 'icons.stripe',
  vercel: 'icons.vercel',
  terminal: 'icons.terminal',
  figma: 'icons.figma',
  wifi: 'icons.wifi',
}

const marks = {
  github: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        stroke="none"
        d="M12 1a11.2 11.2 0 0 0-3.5 21.8c.56.1.77-.25.77-.53v-2.08c-3.12.67-3.78-1.34-3.78-1.34-.51-1.29-1.25-1.63-1.25-1.63-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.93.1-.73.39-1.22.71-1.5-2.49-.28-5.11-1.24-5.11-5.54 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.7.12 2.98.72.79 1.15 1.79 1.15 3.02 0 4.31-2.62 5.25-5.12 5.53.4.35.76 1.03.76 2.08v3.07c0 .29.2.64.77.53A11.2 11.2 0 0 0 12 1"
      />
    </svg>
  ),
  stripe: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        stroke="none"
        d="M10 8c0-1 .8-1.4 2-1.4 1.8 0 4 .57 5.8 1.5V3a15 15 0 0 0-5.9-1C7.1 2 4 4.5 4 8.4c0 6.2 8.6 5.2 8.6 7.9 0 1-.8 1.4-2.2 1.4-1.9 0-4.4-.8-6.2-1.9V21c2 1 4.3 1.4 6.3 1.4 4.8 0 8.1-2.4 8.1-6.5C18.6 9.3 10 10.5 10 8Z"
      />
    </svg>
  ),
  vercel: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path stroke="none" fill="currentColor" d="M0 21 12 1l12 20z" />
    </svg>
  ),
  terminal: <Terminal />,
  figma: <Figma />,
  wifi: <Wifi />,
  mail: <Mail />,
  key: <KeyRound />,
  lock: <LockKeyhole />,
  card: <CreditCard />,
  note: <FileText />,
}

export function EntryIcon(header: Pick<VaultHeader, 'title' | 'icon'>) {
  const icon = resolveIcon(header)
  return (
    <span className="mark" aria-hidden="true">
      {icon === 'auto' ? marks.lock : marks[icon]}
    </span>
  )
}

export function IconPicker({
  title,
  icon,
  onChange,
}: {
  title: string
  icon: VaultIcon
  onChange: (icon: VaultIcon) => void
}) {
  const { t } = useI18n()
  const resolved = resolveIcon({ icon, title })
  return (
    <fieldset className="icon-picker">
      <legend>
        {t('icons.legend')}{' '}
        <span>
          {t(iconLabelKeys[icon])}
          {icon === 'auto' ? ' · ' + t(iconLabelKeys[resolved]) : ''}
        </span>
      </legend>
      <div>
        {(Object.keys(iconLabels) as VaultIcon[]).map((key) => {
          const label = t(iconLabelKeys[key])
          return (
            <label key={key} title={label}>
              <input
                type="radio"
                name="icon"
                aria-label={label}
                checked={key === icon}
                onChange={() => onChange(key)}
              />
              {key === 'auto' ? (
                <span className="mark">AUTO</span>
              ) : (
                <EntryIcon title={title} icon={key} />
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
