import { useState } from 'react'
import {
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LockKeyhole,
} from 'lucide-react'
import { ENTRY_TYPES, ENTRY_TYPE_LABELS } from '@/lib/vault-body'
import type { EntryType, VaultEntryBody } from '@/lib/vault-body'
import { PasswordGenerator } from './password-generator'

const TYPE_ICONS = {
  login: LockKeyhole,
  note: FileText,
  card: CreditCard,
  api_key: KeyRound,
} as const

type Props = {
  value: VaultEntryBody
  onChange: (next: VaultEntryBody) => void
  onSelectType: (nextType: EntryType) => void
  rememberGeneratorOptions?: boolean
}

export function EntryTypeFields({
  value,
  onChange,
  onSelectType,
  rememberGeneratorOptions = true,
}: Props) {
  const [secretVisible, setSecretVisible] = useState(false)

  return (
    <>
      <fieldset className="entry-type-picker">
        <legend>Entry type</legend>
        <div role="radiogroup" aria-label="Entry type">
          {ENTRY_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type]
            const active = value.type === type
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? 'entry-type-btn active' : 'entry-type-btn'}
                onClick={() => onSelectType(type)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{ENTRY_TYPE_LABELS[type]}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      {value.type === 'login' && (
        <div className="typed-fields">
          <label>
            Username or email
            <input
              type="text"
              value={value.username}
              onChange={(event) =>
                onChange({ ...value, username: event.target.value })
              }
              placeholder="name@example.com"
            />
          </label>
          <div className="secret-field">
            <label htmlFor="entry-login-password">Password</label>
            <div className="secret-input-wrap">
              <input
                id="entry-login-password"
                type={secretVisible ? 'text' : 'password'}
                spellCheck={false}
                value={value.password}
                onChange={(event) =>
                  onChange({ ...value, password: event.target.value })
                }
                placeholder="Account password"
              />
              <button
                type="button"
                className="secret-toggle"
                aria-label={secretVisible ? 'Hide password' : 'Show password'}
                onClick={() => setSecretVisible((prev) => !prev)}
              >
                {secretVisible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <PasswordGenerator
            onGenerate={(password) => onChange({ ...value, password })}
            rememberOptions={rememberGeneratorOptions}
          />
          <label>
            Website URL
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder="https://example.com"
            />
          </label>
          <label>
            Notes
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder="Optional recovery info or notes"
            />
          </label>
        </div>
      )}

      {value.type === 'note' && (
        <div className="typed-fields">
          <label>
            Content
            <textarea
              rows={4}
              spellCheck={false}
              value={value.content}
              onChange={(event) =>
                onChange({ ...value, content: event.target.value })
              }
              required={!value.url.trim()}
              placeholder="Secret content"
            />
          </label>
          <PasswordGenerator
            onGenerate={(content) => onChange({ ...value, content })}
            rememberOptions={rememberGeneratorOptions}
          />
          <label>
            Website URL
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder="https://example.com (optional)"
            />
          </label>
        </div>
      )}

      {value.type === 'card' && (
        <div className="typed-fields">
          <label>
            Cardholder name
            <input
              type="text"
              value={value.cardholder}
              onChange={(event) =>
                onChange({ ...value, cardholder: event.target.value })
              }
              placeholder="Name printed on card"
            />
          </label>
          <label>
            Card number
            <input
              type="text"
              inputMode="numeric"
              spellCheck={false}
              value={value.number}
              onChange={(event) =>
                onChange({ ...value, number: event.target.value })
              }
              placeholder="0000 0000 0000 0000"
            />
          </label>
          <div className="typed-row-2">
            <label>
              Expiry (MM/YY)
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={value.expiry}
                onChange={(event) =>
                  onChange({ ...value, expiry: event.target.value })
                }
                placeholder="12/29"
              />
            </label>
            <div className="secret-field">
              <label htmlFor="entry-card-cvv">CVV / CVC</label>
              <div className="secret-input-wrap">
                <input
                  id="entry-card-cvv"
                  type={secretVisible ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={4}
                  value={value.cvv}
                  onChange={(event) =>
                    onChange({ ...value, cvv: event.target.value })
                  }
                  placeholder="123"
                />
                <button
                  type="button"
                  className="secret-toggle"
                  aria-label={secretVisible ? 'Hide CVV' : 'Show CVV'}
                  onClick={() => setSecretVisible((prev) => !prev)}
                >
                  {secretVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>
          <label>
            Website URL
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder="https://bank.example.com (optional)"
            />
          </label>
          <label>
            Notes
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder="Billing ZIP, PIN, or notes"
            />
          </label>
        </div>
      )}

      {value.type === 'api_key' && (
        <div className="typed-fields">
          <div className="secret-field">
            <label htmlFor="entry-api-key">API key / token</label>
            <div className="secret-input-wrap">
              <input
                id="entry-api-key"
                type={secretVisible ? 'text' : 'password'}
                spellCheck={false}
                value={value.key}
                onChange={(event) =>
                  onChange({ ...value, key: event.target.value })
                }
                placeholder="sk_live_..."
              />
              <button
                type="button"
                className="secret-toggle"
                aria-label={secretVisible ? 'Hide API key' : 'Show API key'}
                onClick={() => setSecretVisible((prev) => !prev)}
              >
                {secretVisible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <PasswordGenerator
            onGenerate={(key) => onChange({ ...value, key })}
            rememberOptions={rememberGeneratorOptions}
          />
          <label>
            Key ID / Header
            <input
              type="text"
              spellCheck={false}
              value={value.prefix}
              onChange={(event) =>
                onChange({ ...value, prefix: event.target.value })
              }
              placeholder="e.g. Authorization: Bearer or AKIA..."
            />
          </label>
          <label>
            Endpoint / URL
            <input
              type="text"
              spellCheck={false}
              value={value.endpoint}
              onChange={(event) =>
                onChange({ ...value, endpoint: event.target.value })
              }
              placeholder="https://api.example.com (optional)"
            />
          </label>
          <label>
            Notes
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder="Scopes, expiry, or rotation notes"
            />
          </label>
        </div>
      )}
    </>
  )
}
