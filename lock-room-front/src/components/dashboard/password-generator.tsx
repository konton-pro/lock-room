import { useId, useState } from 'react'
import { Dices } from 'lucide-react'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  clampPasswordLength,
  defaultPasswordOptions,
  estimateStrength,
  generatePassword,
} from '@/lib/password-generator'
import type { PasswordOptions } from '@/lib/password-generator'

type CharacterType = 'lowercase' | 'uppercase' | 'numbers' | 'symbols'

const characterTypes: Array<[CharacterType, string]> = [
  ['lowercase', 'a-z'],
  ['uppercase', 'A-Z'],
  ['numbers', '0-9'],
  ['symbols', '!@#'],
]

export function PasswordGenerator({
  onGenerate,
}: {
  onGenerate: (password: string) => void
}) {
  const panel = useId()
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<PasswordOptions>(
    defaultPasswordOptions,
  )
  const [generated, setGenerated] = useState(false)
  const strength = estimateStrength(options)
  const selected = characterTypes.filter(([type]) => options[type]).length

  const change = (next: Partial<PasswordOptions>) => {
    setOptions((current) => ({ ...current, ...next }))
    setGenerated(false)
  }

  return (
    <div className="generator">
      <button
        type="button"
        className="ghost"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((value) => !value)}
      >
        <Dices /> Password generator
      </button>
      {open && (
        <fieldset id={panel}>
          <label className="length">
            <span>
              Length <b>{options.length}</b>
            </span>
            <input
              type="range"
              min={MIN_PASSWORD_LENGTH}
              max={MAX_PASSWORD_LENGTH}
              value={options.length}
              onChange={(event) =>
                change({ length: clampPasswordLength(+event.target.value) })
              }
            />
          </label>
          <div className="types" role="group" aria-label="Character types">
            {characterTypes.map(([type, label]) => (
              <label key={type}>
                <input
                  type="checkbox"
                  checked={options[type]}
                  disabled={options[type] && selected === 1}
                  onChange={(event) => change({ [type]: event.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div className="result">
            <p
              role="status"
              className={`strength level-${strength.level}`}
              aria-live="polite"
            >
              {generated
                ? `${strength.label} · ${strength.bits} bits`
                : `Estimated: ${strength.label} · ${strength.bits} bits`}
            </p>
            <button
              type="button"
              className="primary"
              onClick={() => {
                onGenerate(generatePassword(options))
                setGenerated(true)
              }}
            >
              Generate
            </button>
          </div>
        </fieldset>
      )}
    </div>
  )
}
