import { Check, Copy, Eye, EyeOff, Pencil, Star, Trash2 } from 'lucide-react'

import type { useVaultCard } from '@/hooks/use-vault-card'
import { getVaultBodyPreview } from '@/lib/vault-body'
import type { VaultHeader } from '@/lib/vault-header'
import { formatDate, formatId } from './dashboard-utils'
import { EntryIcon } from './entry-icon'
import { VaultDetailModal } from './vault-detail-modal'

type Props = {
  item: { cuid: string; createdAt: string }
  header?: VaultHeader
  copyFailed?: boolean
  card: ReturnType<typeof useVaultCard>
  isSelected: boolean
  onOpenDetails: (id: string) => void
  onCloseDetails: () => void
  onEdit: () => void
  requestDelete: () => void
  isDeleting?: boolean
  onEditIcon?: () => void
  onToggleFavorite?: () => void
  onUpdateTags?: (tags: string[]) => void
  isUpdatingHeader?: boolean
  selectedTag?: string | null
  onSelectTag?: (tag: string) => void
  availableTags?: string[]
}
export function VaultCardView({
  item,
  header,
  card,
  copyFailed,
  isSelected,
  onOpenDetails,
  onCloseDetails,
  onEdit,
  requestDelete,
  isDeleting = false,
  onEditIcon,
  onToggleFavorite,
  onUpdateTags,
  isUpdatingHeader = false,
  selectedTag = null,
  onSelectTag,
  availableTags = [],
}: Props) {
  const {
    title,
    body,
    revealed,
    copying,
    copied,
    loadingBody,
    isTitleDecryptFailed,
    isBodyDecryptFailed,
    toggleReveal,
    copy,
  } = card
  const formattedId = formatId(item.cuid)
  const name = isTitleDecryptFailed
    ? 'Unavailable title'
    : (title ?? 'Loading…')
  const icon = header?.icon ?? 'auto'
  const favorite = Boolean(header?.favorite)
  const tags = header?.tags ?? []
  const revealLabel = revealed ? 'Hide content' : 'Reveal content'
  const favoriteLabel = favorite ? 'Remove from favorites' : 'Add to favorites'
  return (
    <>
      <article className={favorite ? 'is-favorite' : undefined}>
        <button
          className="open-entry"
          aria-label={'Open details for ' + formattedId}
          aria-haspopup="dialog"
          aria-expanded={isSelected}
          onClick={() => onOpenDetails(item.cuid)}
        />
        <div className="entry-title">
          <EntryIcon title={name} icon={icon} />
          <div className="info">
            <h3 title={name}>{name}</h3>
            <div className="meta">
              {formattedId}
              <span>{formatDate(item.createdAt)}</span>
            </div>
          </div>
          {onToggleFavorite && (
            <button
              className={
                favorite ? 'favorite-toggle active' : 'favorite-toggle'
              }
              aria-label={favoriteLabel}
              aria-pressed={favorite}
              title={favoriteLabel}
              disabled={!header || isTitleDecryptFailed || isUpdatingHeader}
              onClick={onToggleFavorite}
            >
              <Star />
            </button>
          )}
        </div>
        {tags.length > 0 && (
          <div className="entry-tags" aria-label="Entry tags">
            {tags.map((tag) => {
              const active =
                selectedTag !== null &&
                tag.toLocaleLowerCase() === selectedTag.toLocaleLowerCase()
              return onSelectTag ? (
                <button
                  key={tag}
                  type="button"
                  className={active ? 'entry-tag active' : 'entry-tag'}
                  aria-pressed={active}
                  onClick={() => onSelectTag(tag)}
                >
                  #{tag}
                </button>
              ) : (
                <span key={tag} className="entry-tag">
                  #{tag}
                </span>
              )
            })}
          </div>
        )}
        <div className="secret">
          <div className="data">
            {!revealed ? (
              <span className="mask" aria-label="Content hidden">
                ••••••••••••
              </span>
            ) : loadingBody ? (
              'Loading…'
            ) : isBodyDecryptFailed ? (
              'Content unavailable'
            ) : body !== null ? (
              getVaultBodyPreview(body)
            ) : (
              body
            )}
          </div>
          <div className="actions">
            <button
              className="quick-delete"
              aria-label="Delete entry"
              title="Delete entry"
              disabled={isDeleting}
              onClick={requestDelete}
            >
              <Trash2 />
              {isDeleting && <span className="feedback">DELETING</span>}
            </button>
            <button
              aria-label="Edit entry"
              title="Edit entry"
              disabled={!header || isTitleDecryptFailed}
              onClick={onEdit}
            >
              <Pencil />
            </button>
            <button
              aria-label={revealLabel}
              title={revealLabel}
              onClick={toggleReveal}
            >
              {revealed ? <EyeOff /> : <Eye />}
            </button>
            <button
              aria-label="Copy content"
              title="Copy content"
              disabled={copying}
              onClick={() => void copy()}
            >
              {copied ? <Check /> : <Copy />}
              {(copying || copied || copyFailed) && (
                <span className="feedback" role="status">
                  {copying ? 'COPYING' : copyFailed ? 'COPY FAILED' : 'COPIED'}
                </span>
              )}
            </button>
          </div>
        </div>
      </article>
      {isSelected && (
        <VaultDetailModal
          isOpen
          onEditIcon={onEditIcon}
          title={isTitleDecryptFailed ? null : title}
          icon={icon}
          favorite={favorite}
          tags={tags}
          onToggleFavorite={
            header && !isTitleDecryptFailed ? onToggleFavorite : undefined
          }
          onUpdateTags={
            header && !isTitleDecryptFailed ? onUpdateTags : undefined
          }
          isUpdatingHeader={isUpdatingHeader}
          availableTags={availableTags}
          body={body}
          createdAt={item.createdAt}
          formattedId={formattedId}
          revealed={revealed}
          onToggleReveal={toggleReveal}
          isLoading={loadingBody}
          isDecryptFailed={isBodyDecryptFailed}
          copied={copied}
          copying={copying}
          onCopy={copy}
          copyFailed={copyFailed}
          onRequestDelete={requestDelete}
          onEdit={header ? onEdit : undefined}
          isDeleting={isDeleting}
          onClose={() => {
            if (revealed) toggleReveal()
            onCloseDetails()
          }}
        />
      )}
    </>
  )
}
