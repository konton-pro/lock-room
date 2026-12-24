import { useId, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  clampPasswordLength,
} from '@/lib/password-generator'

type Props = {
  length: number
  onChange: (length: number) => void
}

export function PasswordLength({ length, onChange }: Props) {
  const { t } = useI18n()
  const slider = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const progress =
    (length - MIN_PASSWORD_LENGTH) / (MAX_PASSWORD_LENGTH - MIN_PASSWORD_LENGTH)

  function commit() {
    if (draft) {
      const next = clampPasswordLength(Number(draft))
      if (next !== length) onChange(next)
    }
    setDraft(null)
  }

  return (
    <div className="pg-length">
      <div className="pg-length-heading">
        <label htmlFor={slider}>{t('generator.length')}</label>
        <div className="pg-stepper">
          <button
            type="button"
            aria-label={t('generator.decreaseLength')}
            disabled={length <= MIN_PASSWORD_LENGTH}
            onClick={() => onChange(length - 1)}
          >
            <Minus size={15} />
          </button>
          <input
            type="number"
            inputMode="numeric"
            aria-label={t('generator.lengthAria')}
            min={MIN_PASSWORD_LENGTH}
            max={MAX_PASSWORD_LENGTH}
            value={draft ?? length}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
              if (event.key === 'Escape') setDraft(null)
            }}
          />
          <button
            type="button"
            aria-label={t('generator.increaseLength')}
            disabled={length >= MAX_PASSWORD_LENGTH}
            onClick={() => onChange(length + 1)}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>
      <input
        id={slider}
        className="pg-range"
        type="range"
        min={MIN_PASSWORD_LENGTH}
        max={MAX_PASSWORD_LENGTH}
        value={length}
        style={{ backgroundSize: `${progress * 100}% 2px, 100% 2px` }}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      <div className="pg-scale" aria-hidden="true">
        <span>{MIN_PASSWORD_LENGTH}</span>
        <span>{MAX_PASSWORD_LENGTH}</span>
      </div>
    </div>
  )
}
