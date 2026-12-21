import { useQueries } from '@tanstack/react-query'
import { decryptVaultTitle } from '@/hooks/vault-card-utils'
import type { VaultListItem } from '@/services/vault'
import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import { VaultCard } from './vault-card'
import { VaultEntries } from './vault-entries'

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

  return (
    <VaultEntries
      entries={items.map((item, i) => ({ item, header: headers[i].data }))}
      isLoading={isLoading}
      loadingHeaders={headers.some((header) => header.isPending)}
      query={query}
      rows={rows}
      descending={descending}
      onReset={onReset}
    >
      {({ item, header }) => (
        <VaultCard
          item={item}
          header={header}
          isSelected={selectedCardId === item.cuid}
          onOpenDetails={onOpenCard}
          onCloseDetails={onCloseCard}
          onRequestDelete={onRequestDelete}
          isDeleting={deletingId === item.cuid}
        />
      )}
    </VaultEntries>
  )
}
