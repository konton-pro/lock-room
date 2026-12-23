import { useState } from 'react'
import type { VaultHeader } from '@/lib/vault-header'
import { useUpdateIcon } from '@/hooks/use-update-icon'
import { IconPicker } from './entry-icon'
import { VaultDialog } from './vault-dialog'

export function EditIcon({
  id,
  header,
  onClose,
}: {
  id: string
  header: VaultHeader
  onClose: () => void
}) {
  const [choice, setChoice] = useState(header.icon)
  const update = useUpdateIcon(id, onClose)
  return (
    <VaultDialog
      title="Change icon."
      tag="Vault_01"
      onClose={onClose}
      busy={update.isPending}
    >
      <p>{header.title}</p>
      <fieldset disabled={update.isPending}>
        <IconPicker title={header.title} icon={choice} onChange={setChoice} />
        {update.isError && (
          <p role="alert">Couldn’t save this icon. Try again.</p>
        )}
        <div className="bottom">
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={choice === header.icon}
            onClick={() => update.mutate({ ...header, icon: choice })}
          >
            {update.isPending ? 'Saving…' : 'Save icon'}
          </button>
        </div>
      </fieldset>
    </VaultDialog>
  )
}
