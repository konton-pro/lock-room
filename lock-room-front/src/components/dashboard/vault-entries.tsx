import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Star, Tag } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { VaultHeader } from '@/lib/vault-header'
import { formatId, normalizeSearchText } from './dashboard-utils'

type Entry<T> = { item: T; header?: VaultHeader }
type Props<T> = {
  entries: Entry<T>[]
  query: string
  selectedTag?: string | null
  onSelectTag?: (tag: string | null) => void
  rows: boolean
  descending: boolean
  onReset: () => void
  isLoading?: boolean
  loadingHeaders?: boolean
  children: (entry: Entry<T>) => ReactNode
}

export function VaultEntries<T extends { cuid: string; createdAt: string }>({
  entries,
  query,
  selectedTag = null,
  onSelectTag,
  rows,
  descending,
  onReset,
  isLoading,
  loadingHeaders,
  children,
}: Props<T>) {
  const { t } = useI18n()
  const tagMap = new Map<string, { tag: string; count: number }>()
  for (const { header } of entries) {
    if (!header?.tags.length) continue
    for (const tag of header.tags) {
      const key = tag.toLocaleLowerCase()
      const current = tagMap.get(key)
      if (current) current.count += 1
      else tagMap.set(key, { tag, count: 1 })
    }
  }
  const availableTags = Array.from(tagMap.values()).sort((a, b) =>
    a.tag.localeCompare(b.tag, undefined, { sensitivity: 'base' }),
  )

  const trimmedQuery = query.trim()
  const search = normalizeSearchText(trimmedQuery)
  const normalizedSelectedTag = selectedTag?.toLocaleLowerCase() ?? null

  const matches = entries
    .filter(({ item, header }) => {
      const matchesSearch =
        !search ||
        normalizeSearchText(formatId(item.cuid)).includes(search) ||
        (header ? normalizeSearchText(header.title).includes(search) : false)
      const matchesTag =
        !normalizedSelectedTag ||
        Boolean(
          header?.tags.some(
            (tag) => tag.toLocaleLowerCase() === normalizedSelectedTag,
          ),
        )
      return matchesSearch && matchesTag
    })
    .sort(
      (a, b) =>
        (Date.parse(b.item.createdAt) - Date.parse(a.item.createdAt)) *
        (descending ? 1 : -1),
    )

  const showTagFilter =
    Boolean(onSelectTag) &&
    (availableTags.length > 0 || normalizedSelectedTag !== null)

  const tagFilterBar = showTagFilter && onSelectTag && (
    <div
      className="tag-filter-bar"
      role="group"
      aria-label={t('entries.filterByTag')}
    >
      <span className="tag-filter-label">
        <Tag />
        {t('entries.tags')}
      </span>
      <button
        type="button"
        className={
          normalizedSelectedTag === null ? 'tag-pill active' : 'tag-pill'
        }
        aria-pressed={normalizedSelectedTag === null}
        onClick={() => onSelectTag(null)}
      >
        {t('entries.all')}
      </button>
      {availableTags.map(({ tag, count }) => {
        const active = tag.toLocaleLowerCase() === normalizedSelectedTag
        return (
          <button
            key={tag}
            type="button"
            className={active ? 'tag-pill active' : 'tag-pill'}
            aria-pressed={active}
            onClick={() => onSelectTag(active ? null : tag)}
          >
            #{tag}
            <span className="tag-count">{count}</span>
          </button>
        )
      })}
    </div>
  )

  if (isLoading || (!matches.length && loadingHeaders))
    return (
      <>
        {tagFilterBar}
        <div className="empty" role="status">
          {t('dashboard.loadingEntries')}
        </div>
      </>
    )

  if (!matches.length) {
    const emptyDetail =
      trimmedQuery && selectedTag
        ? t('entries.noMatchQueryTag', {
            query: trimmedQuery,
            tag: selectedTag,
          })
        : trimmedQuery
          ? t('entries.noMatchQuery', { query: trimmedQuery })
          : selectedTag
            ? t('entries.noMatchTag', { tag: selectedTag })
            : null
    const resetLabel = !entries.length
      ? t('toolbar.newEntry')
      : selectedTag && trimmedQuery
        ? t('entries.clearFilters')
        : selectedTag
          ? t('entries.clearFilter')
          : t('entries.clearSearch')
    return (
      <>
        {tagFilterBar}
        <div className="empty" role="status">
          <h2>
            {entries.length ? t('entries.noMatches') : t('entries.emptyVault')}
          </h2>
          {entries.length > 0 && emptyDetail && (
            <p className="empty-detail">{emptyDetail}</p>
          )}
          <button className="ghost" onClick={onReset}>
            {resetLabel}
          </button>
        </div>
      </>
    )
  }

  const favorites = matches.filter(({ header }) => header?.favorite)
  const others = matches.filter(({ header }) => !header?.favorite)
  const gridClass = rows ? 'entries rows' : 'entries'

  if (favorites.length > 0) {
    return (
      <>
        {tagFilterBar}
        <section className="entries-group" aria-label={t('entries.favorites')}>
          <div className="entries-heading">
            <Star />
            <span>{t('entries.favorites')}</span>
            <em>{favorites.length}</em>
          </div>
          <div className={gridClass}>
            {favorites.map((entry) => (
              <Fragment key={entry.item.cuid}>{children(entry)}</Fragment>
            ))}
          </div>
        </section>
        {others.length > 0 && (
          <section
            className="entries-group"
            aria-label={t('entries.vaultEntriesAria')}
          >
            <div className="entries-heading">
              <span>{t('entries.allEntries')}</span>
              <em>{others.length}</em>
            </div>
            <div className={gridClass}>
              {others.map((entry) => (
                <Fragment key={entry.item.cuid}>{children(entry)}</Fragment>
              ))}
            </div>
          </section>
        )}
      </>
    )
  }

  return (
    <>
      {tagFilterBar}
      <section className={gridClass} aria-label={t('entries.vaultEntriesAria')}>
        {matches.map((entry) => (
          <Fragment key={entry.item.cuid}>{children(entry)}</Fragment>
        ))}
      </section>
    </>
  )
}
