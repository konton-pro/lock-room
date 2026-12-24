import { useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { PasswordLength } from './password-length'
import { usePasswordGenerator } from '@/hooks/use-password-generator'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  clampPasswordLength,
} from '@/lib/password-generator'
import type { PasswordStrength } from '@/lib/password-generator'

const types: ReadonlyArray<
  readonly [
    'lowercase' | 'uppercase' | 'numbers' | 'symbols',
    string,
    TranslationKey,
  ]
> = [
  ['lowercase', 'a-z', 'generator.lowercase'],
  ['uppercase', 'A-Z', 'generator.uppercase'],
  ['numbers', '0-9', 'generator.numbers'],
  ['symbols', '!@#', 'generator.symbols'],
]

const strengthKeys: Record<PasswordStrength['label'], TranslationKey> = {
  Weak: 'generator.strength.Weak',
  Fair: 'generator.strength.Fair',
  Good: 'generator.strength.Good',
  Strong: 'generator.strength.Strong',
}

const charClass = (char: string) =>
  /[0-9]/.test(char) ? 'digit' : /[a-zA-Z]/.test(char) ? undefined : 'symbol'

type Props = {
  rememberOptions?: boolean
  /** Called with the current password; shows the secondary action. */
  onUse?: (password: string) => void
  useLabel?: string
  /** Compact: no copy button, for use inside another form. */
  compact?: boolean
  /** Public page with full controls and inline copy. */
  standalone?: boolean
}

export function GeneratorPanel({
  onUse,
  useLabel,
  compact = false,
  standalone = false,
  rememberOptions,
}: Props) {
  const { t } = useI18n()
  const g = usePasswordGenerator(rememberOptions)
  const selected = types.filter(([type]) => g.options[type]).length
  const [turns, setTurns] = useState(0)
  const page = standalone && !compact
  const segments = page ? 12 : 4
  const strengthLabel = t(strengthKeys[g.strength.label])

  const password = (
    <output className="pg-output" aria-label={t('generator.outputAria')}>
      {g.ready ? (
        [...g.password].map((char, index) => (
          <span key={index} className={charClass(char)}>
            {char}
          </span>
        ))
      ) : (
        <span className="placeholder" aria-hidden="true">
          ••••••••••••••••••••
        </span>
      )}
    </output>
  )
  const refresh = (
    <button
      type="button"
      className="pg-icon"
      aria-label={t('generator.refreshAria')}
      title={t('generator.refreshTitle')}
      disabled={!g.ready}
      onClick={() => {
        g.regenerate()
        if (page) setTurns((value) => value + 1)
      }}
    >
      <RefreshCw style={{ transform: `rotate(${turns * 180}deg)` }} />
    </button>
  )
  const copy = !compact && (
    <button
      type="button"
      className="pg-btn main"
      disabled={!g.ready}
      onClick={() => void g.copy()}
    >
      {g.copied ? <Check /> : <Copy />}
      {g.copied ? t('common.copied') : t('common.copy')}
    </button>
  )
  const strength = (
    <div
      className={`pg-strength level-${g.strength.level}`}
      role="status"
      aria-label={t('generator.strengthAria', {
        label: strengthLabel,
        bits: g.strength.bits,
      })}
    >
      <span className="bars" aria-hidden="true">
        {Array.from({ length: segments }, (_, index) => (
          <i key={index} data-lit={index < (g.strength.level * segments) / 4} />
        ))}
      </span>
      {page ? (
        <>
          <span>{strengthLabel}</span>
          <span className="pg-bits">{g.strength.bits} bits</span>
        </>
      ) : (
        <span>
          {strengthLabel} · {g.strength.bits} bits
        </span>
      )}
    </div>
  )

  return (
    <div className={compact ? 'pg compact' : 'pg'} data-standalone={page}>
      {page ? (
        <div className="pg-preview">
          <div className="pg-toolbar">
            <span className="pg-caption">
              [ <span>{t('generator.captionPrefix')}</span>
              {t('generator.captionMain')} ]
            </span>
            {refresh}
            {copy}
          </div>
          {password}
          {strength}
        </div>
      ) : (
        <>
          <div className="pg-result">
            {password}
            {refresh}
          </div>
          {strength}
        </>
      )}
      <span className={g.copyFailed ? 'pg-error' : 'pg-sr'} role="status">
        {g.copyFailed
          ? t('generator.copyFailed')
          : g.copied
            ? t('generator.copiedStatus')
            : ''}
      </span>
      {page ? (
        <PasswordLength
          length={g.options.length}
          onChange={(length) => g.update({ length })}
        />
      ) : (
        <label className="pg-length">
          <span>
            {t('generator.length')} <b>{g.options.length}</b>
          </span>
          <input
            type="range"
            step={1}
            min={MIN_PASSWORD_LENGTH}
            max={MAX_PASSWORD_LENGTH}
            value={g.options.length}
            onChange={(event) =>
              g.update({ length: clampPasswordLength(+event.target.value) })
            }
          />
        </label>
      )}
      <div
        className="pg-types"
        role="group"
        aria-label={t('generator.charTypesAria')}
      >
        {types.map(([type, label, nameKey]) => (
          <label key={type}>
            <input
              type="checkbox"
              checked={g.options[type]}
              disabled={g.options[type] && selected === 1}
              onChange={(event) => g.update({ [type]: event.target.checked })}
            />
            <span>
              {label}
              {page && <small>{t(nameKey)}</small>}
            </span>
          </label>
        ))}
      </div>
      {(onUse || (!page && !compact)) && (
        <div className="pg-actions">
          {onUse && (
            <button
              type="button"
              className={compact ? 'pg-btn main' : 'pg-btn'}
              disabled={!g.ready}
              onClick={() => onUse(g.password)}
            >
              {useLabel ?? t('generator.saveAsEntry')}
            </button>
          )}
          {!page && copy}
        </div>
      )}
    </div>
  )
}
