import { useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from '@/lib/pin-unlock'

interface PinCodeInputProps {
  id: string
  label: string
  value: string
  onChange: (digits: string) => void
  autoFocus?: boolean
  invalid?: boolean
  shakeKey?: number
  statusText?: string
  statusTone?: 'neutral' | 'ok' | 'error'
  compact?: boolean
  disabled?: boolean
  /** Fixed length of a one-time code, which is shown as it is typed. */
  codeLength?: number
}

export function PinCodeInput({
  id,
  label,
  value,
  onChange,
  autoFocus = false,
  invalid = false,
  shakeKey = 0,
  statusText,
  statusTone = 'neutral',
  compact = false,
  disabled = false,
  codeLength,
}: PinCodeInputProps) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const [revealed, setRevealed] = useState(false)

  const visible = revealed || codeLength !== undefined
  const minLength = codeLength ?? PIN_MIN_LENGTH
  const maxLength = codeLength ?? PIN_MAX_LENGTH
  const slots = Array.from({ length: maxLength }, (_, index) => index)
  const activeIndex = Math.min(value.length, maxLength - 1)

  return (
    <div className={`pin-field${compact ? ' pin-field--compact' : ''}`}>
      <div className="pin-field-header">
        <label htmlFor={id}>{label}</label>
        <div className="pin-field-tools">
          {statusText && (
            <span className={`pin-status pin-status--${statusTone}`}>
              {statusText}
            </span>
          )}
          {!codeLength && (
            <button
              type="button"
              className="pin-visibility-btn"
              aria-controls={id}
              aria-label={`${visible ? t('common.hide') : t('common.show')} ${label.toLowerCase()}`}
              disabled={disabled}
              onClick={() => {
                setRevealed((prev) => !prev)
                inputRef.current?.focus()
              }}
            >
              {visible ? (
                <>
                  <EyeOff size={13} aria-hidden="true" />
                  <span>{t('common.hide')}</span>
                </>
              ) : (
                <>
                  <Eye size={13} aria-hidden="true" />
                  <span>{t('common.show')}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div
        className={[
          'pin-slots',
          focused && 'pin-slots--focused',
          invalid && 'pin-slots--invalid',
          shakeKey > 0 &&
            (shakeKey % 2 === 1 ? 'pin-slots--shake-a' : 'pin-slots--shake-b'),
          compact && 'pin-slots--compact',
          codeLength && 'pin-slots--code',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => inputRef.current?.focus()}
      >
        <input
          ref={inputRef}
          id={id}
          className="pin-native-input"
          type={visible ? 'text' : 'password'}
          inputMode="numeric"
          pattern="[0-9]*"
          autoFocus={autoFocus}
          autoComplete={codeLength ? 'one-time-code' : 'off'}
          spellCheck={false}
          maxLength={codeLength ? undefined : maxLength}
          value={value}
          disabled={disabled}
          aria-invalid={invalid ? true : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            const digits = event.target.value
              .replace(/\D/g, '')
              .slice(0, maxLength)
            onChange(digits)
          }}
        />
        {slots.map((index) => {
          const isFilled = index < value.length
          const char = isFilled ? value[index] : ''
          const isRequired = index < minLength
          const isActive =
            focused &&
            !disabled &&
            (value.length < maxLength
              ? index === value.length
              : index === activeIndex)

          return (
            <span
              key={index}
              aria-hidden="true"
              className={[
                'pin-slot',
                isRequired ? 'pin-slot--required' : 'pin-slot--optional',
                isFilled && 'pin-slot--filled',
                isActive && 'pin-slot--active',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {isFilled ? (
                visible ? (
                  <span className="pin-slot-digit">{char}</span>
                ) : (
                  <span className="pin-slot-dot" />
                )
              ) : isActive ? (
                <span className="pin-slot-caret" />
              ) : null}
            </span>
          )
        })}
      </div>
    </div>
  )
}
