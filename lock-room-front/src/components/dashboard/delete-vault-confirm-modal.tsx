import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import { isDecryptFailure } from '@/hooks/vault-card-utils'
import { VaultDialog } from './vault-dialog'

type Props = {
  entry: DeleteVaultEntryRequest
  isDeleting: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => Promise<void>
}
export function DeleteVaultConfirmModal({
  entry,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <VaultDialog
      tag={entry.formattedId}
      title="Delete entry?"
      busy={isDeleting}
      onClose={onCancel}
    >
      <p>
        This will permanently delete{' '}
        {entry.title && !isDecryptFailure(entry.title)
          ? '“' + entry.title + '”'
          : entry.formattedId}{' '}
        from your vault. This action cannot be undone.
      </p>
      {error && <p role="alert">Couldn’t delete this entry. Try again.</p>}
      <div className="bottom">
        <button className="ghost" disabled={isDeleting} onClick={onCancel}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={isDeleting}
          onClick={() => void onConfirm()}
        >
          {isDeleting ? 'Deleting…' : 'Delete entry'}
        </button>
      </div>
    </VaultDialog>
  )
}
