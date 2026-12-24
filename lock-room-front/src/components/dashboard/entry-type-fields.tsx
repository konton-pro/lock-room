import { useState } from 'react'
import {
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LockKeyhole,
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { ENTRY_TYPES } from '@/lib/vault-body'
import type { EntryType, VaultEntryBody } from '@/lib/vault-body'
import { PasswordGenerator } from './password-generator'

const TYPE_ICONS = {
  login: LockKeyhole,
  note: FileText,
  card: CreditCard,
  api_key: KeyRound,
} as const

const TYPE_LABEL_KEYS: Record<EntryType, TranslationKey> = {
  login: 'entry.type.login',
  note: 'entry.type.note',
  card: 'entry.type.card',
  api_key: 'entry.type.api_key',
}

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
  const { t } = useI18n()
  const [secretVisible, setSecretVisible] = useState(false)

  return (
    <>
      <fieldset className="entry-type-picker">
        <legend>{t('entry.typeLegend')}</legend>
        <div role="radiogroup" aria-label={t('entry.typeLegend')}>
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
                <span>{t(TYPE_LABEL_KEYS[type])}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      {value.type === 'login' && (
        <div className="typed-fields">
          <label>
            {t('entry.usernameLabel')}
            <input
              type="text"
              value={value.username}
              onChange={(event) =>
                onChange({ ...value, username: event.target.value })
              }
              placeholder={t('entry.usernamePlaceholder')}
            />
          </label>
          <div className="secret-field">
            <label htmlFor="entry-login-password">
              {t('entry.passwordLabel')}
            </label>
            <div className="secret-input-wrap">
              <input
                id="entry-login-password"
                type={secretVisible ? 'text' : 'password'}
                spellCheck={false}
                value={value.password}
                onChange={(event) =>
                  onChange({ ...value, password: event.target.value })
                }
                placeholder={t('entry.passwordPlaceholder')}
              />
              <button
                type="button"
                className="secret-toggle"
                aria-label={
                  secretVisible
                    ? t('entry.hidePassword')
                    : t('entry.showPassword')
                }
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
            {t('entry.urlLabel')}
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder={t('entry.urlPlaceholder')}
            />
          </label>
          <label>
            {t('entry.notesLabel')}
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder={t('entry.notesLoginPlaceholder')}
            />
          </label>
        </div>
      )}

      {value.type === 'note' && (
        <div className="typed-fields">
          <label>
            {t('entry.contentLabel')}
            <textarea
              rows={4}
              spellCheck={false}
              value={value.content}
              onChange={(event) =>
                onChange({ ...value, content: event.target.value })
              }
              required={!value.url.trim()}
              placeholder={t('entry.contentPlaceholder')}
            />
          </label>
          <PasswordGenerator
            onGenerate={(content) => onChange({ ...value, content })}
            rememberOptions={rememberGeneratorOptions}
          />
          <label>
            {t('entry.urlLabel')}
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder={t('entry.urlOptionalPlaceholder')}
            />
          </label>
        </div>
      )}

      {value.type === 'card' && (
        <div className="typed-fields">
          <label>
            {t('entry.cardholderLabel')}
            <input
              type="text"
              value={value.cardholder}
              onChange={(event) =>
                onChange({ ...value, cardholder: event.target.value })
              }
              placeholder={t('entry.cardholderPlaceholder')}
            />
          </label>
          <label>
            {t('entry.cardNumberLabel')}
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
              {t('entry.expiryLabel')}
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
              <label htmlFor="entry-card-cvv">{t('entry.cvvLabel')}</label>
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
                  aria-label={
                    secretVisible ? t('entry.hideCvv') : t('entry.showCvv')
                  }
                  onClick={() => setSecretVisible((prev) => !prev)}
                >
                  {secretVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>
          <label>
            {t('entry.urlLabel')}
            <input
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder={t('entry.bankUrlOptionalPlaceholder')}
            />
          </label>
          <label>
            {t('entry.notesLabel')}
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder={t('entry.cardNotesPlaceholder')}
            />
          </label>
        </div>
      )}

      {value.type === 'api_key' && (
        <div className="typed-fields">
          <div className="secret-field">
            <label htmlFor="entry-api-key">{t('entry.apiKeyLabel')}</label>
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
                aria-label={
                  secretVisible ? t('entry.hideApiKey') : t('entry.showApiKey')
                }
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
            {t('entry.keyIdLabel')}
            <input
              type="text"
              spellCheck={false}
              value={value.prefix}
              onChange={(event) =>
                onChange({ ...value, prefix: event.target.value })
              }
              placeholder={t('entry.keyIdPlaceholder')}
            />
          </label>
          <label>
            {t('entry.endpointLabel')}
            <input
              type="text"
              spellCheck={false}
              value={value.endpoint}
              onChange={(event) =>
                onChange({ ...value, endpoint: event.target.value })
              }
              placeholder={t('entry.endpointPlaceholder')}
            />
          </label>
          <label>
            {t('entry.notesLabel')}
            <textarea
              rows={2}
              spellCheck={false}
              value={value.notes}
              onChange={(event) =>
                onChange({ ...value, notes: event.target.value })
              }
              placeholder={t('entry.apiNotesPlaceholder')}
            />
          </label>
        </div>
      )}
    </>
  )
}
