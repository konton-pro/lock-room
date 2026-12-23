import { useState } from 'react'
import { EditIcon } from './edit-icon'
import { VaultCardView } from './vault-card-view'
import { useUpdateHeader } from '@/hooks/use-update-header'
import { useVaultCard } from '@/hooks/use-vault-card'
import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import type { VaultListItem } from '@/services/vault'
import type { VaultHeader } from '@/lib/vault-header'
import { formatId } from './dashboard-utils'
import { EditEntryModal } from './edit-entry-modal'

type Props = {
  item: VaultListItem
  header?: VaultHeader
  isSelected: boolean
  onOpenDetails: (id: string) => void
  onCloseDetails: () => void
  onRequestDelete: (entry: DeleteVaultEntryRequest) => void
  isDeleting: boolean
  selectedTag?: string | null
  onSelectTag?: (tag: string) => void
  availableTags?: string[]
}
export function VaultCard({
  item,
  header,
  isSelected,
  onOpenDetails,
  onCloseDetails,
  onRequestDelete,
  isDeleting,
  selectedTag = null,
  onSelectTag,
  availableTags = [],
}: Props) {
  const card = useVaultCard(item, header?.title)
  const headerUpdate = useUpdateHeader(item.cuid)
  const [editing, setEditing] = useState(false)
  const [editingIcon, setEditingIcon] = useState(false)
  const formattedId = formatId(item.cuid)

  const toggleFavorite = () => {
    if (!header || card.isTitleDecryptFailed || headerUpdate.isPending) return
    headerUpdate.mutate({ ...header, favorite: !header.favorite })
  }

  const updateTags = (tags: string[]) => {
    if (!header || card.isTitleDecryptFailed || headerUpdate.isPending) return
    headerUpdate.mutate({ ...header, tags })
  }

  return (
    <>
      <VaultCardView
        item={item}
        header={header}
        card={card}
        onEditIcon={() => setEditingIcon(true)}
        onToggleFavorite={toggleFavorite}
        onUpdateTags={updateTags}
        isUpdatingHeader={headerUpdate.isPending}
        selectedTag={selectedTag}
        onSelectTag={onSelectTag}
        availableTags={availableTags}
        isSelected={isSelected}
        onOpenDetails={onOpenDetails}
        onCloseDetails={onCloseDetails}
        onEdit={() => setEditing(true)}
        requestDelete={() =>
          onRequestDelete({ id: item.cuid, formattedId, title: card.title })
        }
        isDeleting={isDeleting}
      />
      {editingIcon &&
        isSelected &&
        header &&
        card.title &&
        !card.isTitleDecryptFailed && (
          <EditIcon
            id={item.cuid}
            header={header}
            onClose={() => setEditingIcon(false)}
          />
        )}
      {editing && header && (
        <EditEntryModal
          item={item}
          header={header}
          formattedId={formattedId}
          suggestedTags={availableTags}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}
