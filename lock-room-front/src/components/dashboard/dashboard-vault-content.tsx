import { useQueries } from '@tanstack/react-query'
import { useSiteBackfill } from '@/hooks/use-site-backfill'
import { decryptVaultTitle } from '@/hooks/vault-card-utils'
import { normalizeTags } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import { VaultCard } from './vault-card'
import { VaultEntries } from './vault-entries'

type Props = {
  items: VaultListItem[]
  query: string
  selectedTag: string | null
  onSelectTag: (tag: string | null) => void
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
  selectedTag,
  onSelectTag,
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

  const entries = items.map((item, i) => ({ item, header: headers[i].data }))
  useSiteBackfill(entries)

  const availableTags = normalizeTags(
    headers.flatMap((header) => header.data?.tags ?? []),
  ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))

  const toggleTagFilter = (tag: string) => {
    const isActive =
      selectedTag !== null &&
      selectedTag.toLocaleLowerCase() === tag.toLocaleLowerCase()
    onSelectTag(isActive ? null : tag)
  }

  return (
    <VaultEntries
      entries={entries}
      isLoading={isLoading}
      loadingHeaders={headers.some((header) => header.isPending)}
      query={query}
      selectedTag={selectedTag}
      onSelectTag={onSelectTag}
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
          selectedTag={selectedTag}
          onSelectTag={toggleTagFilter}
          availableTags={availableTags}
        />
      )}
    </VaultEntries>
  )
}
