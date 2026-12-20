import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useUpdateEntry } from '@/hooks/use-update-entry'
import {
  createVaultBodyQueryOptions,
  isDecryptFailure,
} from '@/hooks/vault-card-utils'
import type { VaultHeader, VaultIcon } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { IconPicker } from './entry-icon'
import { PasswordGenerator } from './password-generator'
import { VaultDialog } from './vault-dialog'

type Props = {
  item: VaultListItem
  header: VaultHeader
  formattedId: string
  onClose: () => void
}

export function EditEntryModal({ item, header, formattedId, onClose }: Props) {
  const bodyQuery = useQuery(createVaultBodyQueryOptions(item))
  const loaded = bodyQuery.data
  const unavailable =
    bodyQuery.isError || (loaded !== undefined && isDecryptFailure(loaded))
  return (
    <VaultDialog tag={formattedId} title="Edit entry." onClose={onClose}>
      {unavailable ? (
        <>
          <p role="alert">This entry can’t be edited because its content is unavailable.</p>
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      ) : loaded === undefined ? (
        <p role="status">Loading…</p>
      ) : (
        <EditEntryForm
          id={item.cuid}
          header={header}
          initialBody={loaded}
          onClose={onClose}
        />
      )}
    </VaultDialog>
  )
}

function EditEntryForm({
  id,
  header,
  initialBody,
  onClose,
}: {
  id: string
  header: VaultHeader
  initialBody: string
  onClose: () => void
}) {
  const [title, setTitle] = useState(header.title)
  const [icon, setIcon] = useState<VaultIcon>(header.icon)
  const [body, setBody] = useState(initialBody)
  const update = useUpdateEntry(id, onClose)
  const changed =
    title.trim() !== header.title ||
    icon !== header.icon ||
    body !== initialBody
  const valid = !!title.trim() && !!body.trim()
  return (
    <form
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault()
        if (!update.isPending && valid && changed)
          update.mutate({ title: title.trim(), icon, body })
      }}
    >
      <fieldset disabled={update.isPending}>
        <label>
          Entry title
          <input
            value={title}
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
            required
            placeholder="Label your entry"
          />
        </label>
        <IconPicker title={title} icon={icon} onChange={setIcon} />
        <label>
          Content
          <textarea
            rows={4}
            spellCheck={false}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            required
            placeholder="Secret content"
          />
        </label>
          <PasswordGenerator onGenerate={setBody} />
        {update.isError && (
          <p role="alert">Couldn’t save your changes. Try again.</p>
        )}
        <div className="bottom">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid || !changed}
            className="primary"
          >
            {update.isPending ? 'Saving…' : 'Save changes'} <Save />
          </button>
        </div>
      </fieldset>
    </form>
  )
}
