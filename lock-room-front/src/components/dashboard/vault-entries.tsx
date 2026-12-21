import { Fragment } from 'react'
import type { ReactNode } from 'react'
import type { VaultHeader } from '@/lib/vault-header'
import { formatId } from './dashboard-utils'

type Entry<T> = { item: T; header?: VaultHeader }
type Props<T> = {
  entries: Entry<T>[]
  query: string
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
  rows,
  descending,
  onReset,
  isLoading,
  loadingHeaders,
  children,
}: Props<T>) {
  const search = query.trim().toLowerCase()
  const matches = entries
    .filter(
      ({ item, header }) =>
        !search ||
        formatId(item.cuid).toLowerCase().includes(search) ||
        header?.title.toLowerCase().includes(search),
    )
    .sort(
      (a, b) =>
        (Date.parse(b.item.createdAt) - Date.parse(a.item.createdAt)) *
        (descending ? 1 : -1),
    )
  if (isLoading || (!matches.length && loadingHeaders))
    return (
      <div className="empty" role="status">
        Loading entries…
      </div>
    )
  if (!matches.length)
    return (
      <div className="empty">
        <h2>
          {entries.length ? 'No matching entries.' : 'Your vault is empty.'}
        </h2>
        <button className="ghost" onClick={onReset}>
          {entries.length ? 'Clear search' : 'New entry'}
        </button>
      </div>
    )
  return (
    <section
      className={rows ? 'entries rows' : 'entries'}
      aria-label="Vault entries"
    >
      {matches.map((entry) => (
        <Fragment key={entry.item.cuid}>{children(entry)}</Fragment>
      ))}
    </section>
  )
}
