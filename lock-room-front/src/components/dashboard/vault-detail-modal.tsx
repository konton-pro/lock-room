import { Check, Copy, Eye, EyeOff, Pencil, Star, Trash2 } from 'lucide-react'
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
  if (!isOpen) return null
  const favoriteLabel = favorite ? 'Remove from favorites' : 'Add to favorites'
  return (
    <VaultDialog
      tag={formattedId}
      title={title ?? 'Unavailable title'}
      onClose={onClose}
    >
      <div className="detail-meta">
        <p>Created {formatDate(createdAt)}</p>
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
      <pre>
        {!revealed ? (
          <span className="mask" aria-label="Content hidden">
            ••••••••••••
          </span>
        ) : isLoading ? (
          'Loading…'
        ) : isDecryptFailed ? (
          'Content unavailable'
        ) : (
          body
        )}
      </pre>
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
