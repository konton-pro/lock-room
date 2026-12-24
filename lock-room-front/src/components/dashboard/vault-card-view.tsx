import { Check, Copy, Eye, EyeOff, Pencil, Star, Trash2 } from 'lucide-react'

import type { useVaultCard } from '@/hooks/use-vault-card'
import { useI18n } from '@/lib/i18n'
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
  const { locale, t } = useI18n()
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
    ? t('card.unavailableTitle')
    : (title ?? t('common.loading'))
  const icon = header?.icon ?? 'auto'
  const favorite = Boolean(header?.favorite)
  const tags = header?.tags ?? []
  const revealLabel = revealed ? t('card.hideContent') : t('card.revealContent')
  const favoriteLabel = favorite
    ? t('card.removeFavorite')
    : t('card.addFavorite')
  return (
    <>
      <article className={favorite ? 'is-favorite' : undefined}>
        <button
          className="open-entry"
          aria-label={t('card.openDetails', { id: formattedId })}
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
              <span>{formatDate(item.createdAt, locale)}</span>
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
          <div className="entry-tags" aria-label={t('card.entryTagsAria')}>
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
              <span className="mask" aria-label={t('card.contentHidden')}>
                ••••••••••••
              </span>
            ) : loadingBody ? (
              t('common.loading')
            ) : isBodyDecryptFailed ? (
              t('card.contentUnavailable')
            ) : body !== null ? (
              getVaultBodyPreview(body)
            ) : (
              body
            )}
          </div>
          <div className="actions">
            <button
              className="quick-delete"
              aria-label={t('card.deleteEntry')}
              title={t('card.deleteEntry')}
              disabled={isDeleting}
              onClick={requestDelete}
            >
              <Trash2 />
              {isDeleting && (
                <span className="feedback">{t('card.feedbackDeleting')}</span>
              )}
            </button>
            <button
              aria-label={t('card.editEntry')}
              title={t('card.editEntry')}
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
              aria-label={t('card.copyContent')}
              title={t('card.copyContent')}
              disabled={copying}
              onClick={() => void copy()}
            >
              {copied ? <Check /> : <Copy />}
              {(copying || copied || copyFailed) && (
                <span className="feedback" role="status">
                  {copying
                    ? t('card.feedbackCopying')
                    : copyFailed
                      ? t('card.feedbackCopyFailed')
                      : t('card.feedbackCopied')}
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
