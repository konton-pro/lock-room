import { Check, Copy, RefreshCw } from 'lucide-react'
import { usePasswordGenerator } from '@/hooks/use-password-generator'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  clampPasswordLength,
} from '@/lib/password-generator'

const types = [
  ['lowercase', 'a-z'],
  ['uppercase', 'A-Z'],
  ['numbers', '0-9'],
  ['symbols', '!@#'],
] as const

const charClass = (char: string) =>
  /[0-9]/.test(char) ? 'digit' : /[a-zA-Z]/.test(char) ? undefined : 'symbol'

type Props = {
  /** Called with the current password; shows the secondary action. */
  onUse?: (password: string) => void
  useLabel?: string
  /** Compact: no copy button, for use inside another form. */
  compact?: boolean
}

export function GeneratorPanel({
  onUse,
  useLabel = 'Save as entry',
  compact = false,
}: Props) {
  const g = usePasswordGenerator()
  const selected = types.filter(([type]) => g.options[type]).length
  return (
    <div className={compact ? 'pg compact' : 'pg'}>
      <div className="pg-result">
        <output className="pg-output" aria-label="Generated password">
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
        <button
          type="button"
          className="pg-icon"
          aria-label="Generate another password"
          title="Generate another"
          disabled={!g.ready}
          onClick={g.regenerate}
        >
          <RefreshCw />
        </button>
      </div>
      <div
        className={`pg-strength level-${g.strength.level}`}
        role="status"
        aria-label={`Strength ${g.strength.label}, ${g.strength.bits} bits`}
      >
        <span className="bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>
          {g.strength.label} · {g.strength.bits} bits
        </span>
      </div>
      <label className="pg-length">
        <span>
          Length <b>{g.options.length}</b>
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
      <div className="pg-types" role="group" aria-label="Character types">
        {types.map(([type, label]) => (
          <label key={type}>
            <input
              type="checkbox"
              checked={g.options[type]}
              disabled={g.options[type] && selected === 1}
              onChange={(event) => g.update({ [type]: event.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="pg-actions">
        {onUse && (
          <button
            type="button"
            className={compact ? 'pg-btn main' : 'pg-btn'}
            disabled={!g.ready}
            onClick={() => onUse(g.password)}
          >
            {useLabel}
          </button>
        )}
        {!compact && (
          <button
            type="button"
            className="pg-btn main"
            disabled={!g.ready}
            onClick={() => void g.copy()}
          >
            {g.copied ? <Check /> : <Copy />}
            {g.copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
      <span className="pg-sr" role="status">
        {g.copied ? 'Password copied to the clipboard' : ''}
      </span>
    </div>
  )
}
