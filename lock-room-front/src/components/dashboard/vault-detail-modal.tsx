import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import {
  CLIPBOARD_CLEAR_DELAY_MS,
  copySecretToClipboard,
} from '@/lib/clipboard-clear'
import {
  ENTRY_TYPE_LABELS,
  formatCardNumberDisplay,
  getSafeExternalUrl,
  parseVaultBody,
} from '@/lib/vault-body'
import type { VaultEntryBody } from '@/lib/vault-body'
import type { VaultIcon } from '@/lib/vault-header'
import { formatDate } from './dashboard-utils'
import { EntryIcon } from './entry-icon'
import { TagEditor } from './tag-editor'
import { VaultDialog } from './vault-dialog'

type VaultDetailModalProps = {
  isOpen: boolean
  onEditIcon?: () => void
  icon?: VaultIcon
  favorite?: boolean
  tags?: string[]
  onToggleFavorite?: () => void
  onUpdateTags?: (tags: string[]) => void
  isUpdatingHeader?: boolean
  availableTags?: string[]
  onClose: () => void
  title: string | null
  body: string | null
  createdAt: string
  formattedId: string
  revealed: boolean
  onToggleReveal: () => void
  isLoading: boolean
  isDecryptFailed: boolean
  copied: boolean
  copying?: boolean
  copyFailed?: boolean
  onCopy: () => Promise<void>
  onRequestDelete: () => void
  onEdit?: () => void
  isDeleting: boolean
}

type DetailField = {
  id: string
  label: string
  value: string
  display?: string
  secret?: boolean
  multiline?: boolean
  href?: string | null
}

function buildDetailFields(entry: VaultEntryBody): DetailField[] {
  const fields: DetailField[] = []
  switch (entry.type) {
    case 'login':
      if (entry.username.trim()) {
        fields.push({
          id: 'username',
          label: 'Username',
          value: entry.username,
        })
      }
      if (entry.password) {
        fields.push({
          id: 'password',
          label: 'Password',
          value: entry.password,
          secret: true,
        })
      }
      if (entry.url.trim()) {
        fields.push({
          id: 'url',
          label: 'Website URL',
          value: entry.url,
          href: getSafeExternalUrl(entry.url),
        })
      }
      if (entry.notes.trim()) {
        fields.push({
          id: 'notes',
          label: 'Notes',
          value: entry.notes,
          multiline: true,
        })
      }
      return fields

    case 'card':
      if (entry.cardholder.trim()) {
        fields.push({
          id: 'cardholder',
          label: 'Cardholder',
          value: entry.cardholder,
        })
      }
      if (entry.number.trim()) {
        fields.push({
          id: 'number',
          label: 'Card number',
          value: entry.number,
          display: formatCardNumberDisplay(entry.number),
          secret: true,
        })
      }
      if (entry.expiry.trim()) {
        fields.push({ id: 'expiry', label: 'Expiry', value: entry.expiry })
      }
      if (entry.cvv.trim()) {
        fields.push({
          id: 'cvv',
          label: 'CVV / CVC',
          value: entry.cvv,
          secret: true,
        })
      }
      if (entry.url.trim()) {
        fields.push({
          id: 'url',
          label: 'Website URL',
          value: entry.url,
          href: getSafeExternalUrl(entry.url),
        })
      }
      if (entry.notes.trim()) {
        fields.push({
          id: 'notes',
          label: 'Notes',
          value: entry.notes,
          multiline: true,
        })
      }
      return fields

    case 'api_key':
      if (entry.prefix.trim()) {
        fields.push({
          id: 'prefix',
          label: 'Key ID / Header',
          value: entry.prefix,
        })
      }
      if (entry.endpoint.trim()) {
        fields.push({
          id: 'endpoint',
          label: 'Endpoint',
          value: entry.endpoint,
          href: getSafeExternalUrl(entry.endpoint),
        })
      }
      if (entry.notes.trim()) {
        fields.push({
          id: 'notes',
          label: 'Notes',
          value: entry.notes,
          multiline: true,
        })
      }
      return fields

    case 'note':
      if (entry.url.trim()) {
        if (entry.content.trim()) {
          fields.push({
            id: 'content',
            label: 'Content',
            value: entry.content,
            multiline: true,
          })
        }
        fields.push({
          id: 'url',
          label: 'Website URL',
          value: entry.url,
          href: getSafeExternalUrl(entry.url),
        })
      }
      return fields
  }
}

export function VaultDetailModal({
  isOpen,
  onEditIcon,
  icon = 'auto',
  favorite = false,
  tags = [],
  onToggleFavorite,
  onUpdateTags,
  isUpdatingHeader = false,
  availableTags = [],
  onClose,
  title,
  body,
  createdAt,
  formattedId,
  revealed,
  onToggleReveal,
  isLoading,
  isDecryptFailed,
  copied,
  copying,
  copyFailed,
  onCopy,
  onRequestDelete,
  onEdit,
  isDeleting,
}: VaultDetailModalProps) {
  const [copiedField, setCopiedField] = useState<{
    id: string
    label: string
  } | null>(null)
  const fieldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clipboardSeconds = Math.round(CLIPBOARD_CLEAR_DELAY_MS / 1000)

  useEffect(() => {
    return () => {
      if (fieldTimerRef.current !== null) clearTimeout(fieldTimerRef.current)
    }
  }, [])

  if (!isOpen) return null

  const parsed =
    revealed && !isLoading && !isDecryptFailed && body !== null
      ? parseVaultBody(body)
      : null
  const fields = parsed ? buildDetailFields(parsed.entry) : []
  const cardEntry = parsed?.entry.type === 'card' ? parsed.entry : null
  const apiKeyEntry = parsed?.entry.type === 'api_key' ? parsed.entry : null
  const hasStructuredView = Boolean(
    cardEntry || (apiKeyEntry && apiKeyEntry.key) || fields.length > 0,
  )
  const favoriteLabel = favorite ? 'Remove from favorites' : 'Add to favorites'

  const copySingleValue = async (id: string, label: string, value: string) => {
    try {
      await copySecretToClipboard(value)
      if (fieldTimerRef.current !== null) clearTimeout(fieldTimerRef.current)
      setCopiedField({ id, label })
      fieldTimerRef.current = setTimeout(() => {
        setCopiedField(null)
        fieldTimerRef.current = null
      }, 1800)
    } catch {
      // Ignore clipboard failures on individual field copy.
    }
  }

  return (
    <VaultDialog
      tag={formattedId}
      title={title ?? 'Unavailable title'}
      onClose={onClose}
    >
      <div className="detail-meta">
        <div className="detail-meta-info">
          <p>Created {formatDate(createdAt)}</p>
          {parsed && (
            <span className="detail-type-badge">
              {ENTRY_TYPE_LABELS[parsed.entry.type]}
            </span>
          )}
        </div>
        <div className="detail-meta-actions">
          {onToggleFavorite && title && (
            <button
              type="button"
              className={
                favorite ? 'detail-favorite active' : 'detail-favorite'
              }
              aria-label={favoriteLabel}
              aria-pressed={favorite}
              title={favoriteLabel}
              disabled={isUpdatingHeader}
              onClick={onToggleFavorite}
            >
              <Star />
            </button>
          )}
          {onEditIcon && title && (
            <button
              className="edit-icon"
              aria-label="Change icon"
              title="Change icon"
              onClick={onEditIcon}
            >
              <EntryIcon title={title} icon={icon} />
              <Pencil size={14} />
            </button>
          )}
        </div>
      </div>

      {!revealed ? (
        <pre>
          <span className="mask" aria-label="Content hidden">
            ••••••••••••
          </span>
        </pre>
      ) : isLoading ? (
        <pre>Loading…</pre>
      ) : isDecryptFailed ? (
        <pre>Content unavailable</pre>
      ) : hasStructuredView ? (
        <div className="detail-structured">
          {cardEntry && (
            <div className="detail-card-visual" aria-hidden="true">
              <div className="detail-card-top">
                <span className="detail-card-chip" />
                <span className="detail-card-kind">[ CARD ]</span>
              </div>
              <div className="detail-card-number">
                {cardEntry.number.trim()
                  ? formatCardNumberDisplay(cardEntry.number)
                  : '•••• •••• •••• ••••'}
              </div>
              <div className="detail-card-bottom">
                <div>
                  <span className="detail-card-sublabel">Cardholder</span>
                  <span className="detail-card-subvalue">
                    {cardEntry.cardholder.trim() || '—'}
                  </span>
                </div>
                <div className="detail-card-expiry">
                  <span className="detail-card-sublabel">Valid thru</span>
                  <span className="detail-card-subvalue">
                    {cardEntry.expiry.trim() || 'MM/YY'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {apiKeyEntry && apiKeyEntry.key && (
            <div className="detail-token-box">
              <div className="detail-token-header">
                <span>API key</span>
                <button
                  type="button"
                  className={
                    copiedField?.id === 'api-key'
                      ? 'detail-field-copy copied'
                      : 'detail-field-copy'
                  }
                  aria-label="Copy API key"
                  onClick={() =>
                    void copySingleValue('api-key', 'API key', apiKeyEntry.key)
                  }
                >
                  {copiedField?.id === 'api-key' ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <code className="detail-token-value">{apiKeyEntry.key}</code>
            </div>
          )}

          {fields.length > 0 && (
            <dl className="detail-fields">
              {fields.map((field) => {
                const isCopied = copiedField?.id === field.id
                return (
                  <div key={field.id} className="detail-field-row">
                    <dt>{field.label}</dt>
                    <dd>
                      <div className="detail-field-value">
                        {field.href ? (
                          <a
                            className="detail-field-link"
                            href={field.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{field.display ?? field.value}</span>
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        ) : (
                          <span
                            className={
                              field.multiline
                                ? 'detail-field-text multiline'
                                : field.secret
                                  ? 'detail-field-text mono'
                                  : 'detail-field-text'
                            }
                          >
                            {field.display ?? field.value}
                          </span>
                        )}
                        <button
                          type="button"
                          className={
                            isCopied
                              ? 'detail-field-copy copied'
                              : 'detail-field-copy'
                          }
                          aria-label={`Copy ${field.label}`}
                          title={`Copy ${field.label}`}
                          onClick={() =>
                            void copySingleValue(
                              field.id,
                              field.label,
                              field.value,
                            )
                          }
                        >
                          {isCopied ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </dd>
                  </div>
                )
              })}
            </dl>
          )}

          {copiedField && (
            <p className="detail-copy-banner" role="status">
              <Check size={13} aria-hidden="true" />
              <span>
                Copied {copiedField.label} · clears in {clipboardSeconds}s
              </span>
            </p>
          )}
        </div>
      ) : (
        <pre>{parsed?.entry.type === 'note' ? parsed.entry.content : body}</pre>
      )}

      {onUpdateTags && title ? (
        <TagEditor
          compact
          tags={tags}
          onChange={onUpdateTags}
          disabled={isUpdatingHeader}
          suggestions={availableTags}
        />
      ) : (
        tags.length > 0 && (
          <div className="tag-list detail-tags" aria-label="Entry tags">
            {tags.map((tag) => (
              <span key={tag} className="tag-chip">
                <span>#{tag}</span>
              </span>
            ))}
          </div>
        )
      )}
      {copyFailed && (
        <p role="status">
          Could not copy. Reveal the content and copy it manually.
        </p>
      )}
      <div className="bottom">
        <button
          className="ghost"
          title="Delete entry"
          aria-label={isDeleting ? '[ DELETING ]' : '[ DELETE_ENTRY ]'}
          disabled={isDeleting}
          onClick={onRequestDelete}
        >
          <Trash2 />
        </button>
        {onEdit && title && (
          <button
            className="ghost"
            title="Edit entry"
            aria-label="Edit entry"
            onClick={onEdit}
          >
            <Pencil />
          </button>
        )}
        <button className="ghost" onClick={onToggleReveal}>
          {revealed ? <EyeOff /> : <Eye />}
          {revealed ? 'Hide' : 'Reveal'}
        </button>
        <button
          className="primary"
          disabled={copying}
          onClick={() => void onCopy()}
        >
          {copied ? <Check /> : <Copy />}
          {copying ? 'Copying' : copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </VaultDialog>
  )
}
