import { useQueries } from '@tanstack/react-query'
import { decryptVaultTitle } from '@/hooks/vault-card-utils'
import type { VaultListItem } from '@/services/vault'
import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import { VaultCard } from './vault-card'
import { formatId } from './dashboard-utils'

type Props = {
  items: VaultListItem[]
  query: string
  rows: boolean
  descending: boolean
  onReset: () => void
  isLoading: boolean
  selectedCardId: string | null
  onOpenCard: (id: string) => void
  onCloseCard: () => void
  onRequestDelete: (entry: DeleteVaultEntryRequest) => void
  deletingId: string | null
}

export function DashboardVaultContent({
  items,
  query,
  rows,
  descending,
  onReset,
  isLoading,
  selectedCardId,
  onOpenCard,
  onCloseCard,
  onRequestDelete,
  deletingId,
}: Props) {
  const headers = useQueries({
    queries: items.map((item) => ({
      queryKey: [
        'vault',
        'title',
        item.cuid,
        item.clientHeaderIv ?? item.clientIv,
      ],
      queryFn: () => decryptVaultTitle(item),
      staleTime: Infinity,
      retry: false,
    })),
  })
  const search = query.trim().toLowerCase()
  const matches = items
    .map((item, i) => ({ item, header: headers[i].data }))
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
  if (
    isLoading ||
    (!matches.length && headers.some((header) => header.isPending))
  )
    return (
      <div className="empty" role="status">
        Loading entries…
      </div>
    )
  if (!matches.length)
    return (
      <div className="empty">
        <h2>
          {items.length ? 'No matching entries.' : 'Your vault is empty.'}
        </h2>
        <button className="ghost" onClick={onReset}>
          {items.length ? 'Clear search' : 'New entry'}
        </button>
      </div>
    )
  return (
    <section
      className={rows ? 'entries rows' : 'entries'}
      aria-label="Vault entries"
    >
      {matches.map(({ item, header }) => (
        <VaultCard
          key={item.cuid}
          item={item}
          header={header}
          isSelected={selectedCardId === item.cuid}
          onOpenDetails={onOpenCard}
          onCloseDetails={onCloseCard}
          onRequestDelete={onRequestDelete}
          isDeleting={deletingId === item.cuid}
        />
      ))}
    </section>
  )
}
