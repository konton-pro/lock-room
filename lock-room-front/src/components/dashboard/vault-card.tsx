import { useState } from 'react'
import { EditIcon } from './edit-icon'
import { VaultCardView } from './vault-card-view'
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
}
export function VaultCard({
  item,
  header,
  isSelected,
  onOpenDetails,
  onCloseDetails,
  onRequestDelete,
  isDeleting,
}: Props) {
  const card = useVaultCard(item, header?.title)
  const [editing, setEditing] = useState(false)
  const [editingIcon, setEditingIcon] = useState(false)
  const formattedId = formatId(item.cuid)
  return (
    <>
      <VaultCardView
        item={item}
        header={header}
        card={card}
        onEditIcon={() => setEditingIcon(true)}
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
        card.title &&
        !card.isTitleDecryptFailed && (
          <EditIcon
            id={item.cuid}
            title={card.title}
            icon={header?.icon ?? 'auto'}
            onClose={() => setEditingIcon(false)}
          />
        )}
      {editing && header && (
        <EditEntryModal
          item={item}
          header={header}
          formattedId={formattedId}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}
