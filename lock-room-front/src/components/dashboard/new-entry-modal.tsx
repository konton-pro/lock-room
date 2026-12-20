import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNewEntry } from '@/hooks/use-new-entry'
import type { VaultIcon } from '@/lib/vault-header'
import { IconPicker } from './entry-icon'
import { PasswordGenerator } from './password-generator'
import { VaultDialog } from './vault-dialog'

export function NewEntryModal({
  onClose,
  onCreated,
  initialBody = '',
}: {
  onClose: () => void
  onCreated: () => void
  initialBody?: string
}) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState(initialBody)
  const [icon, setIcon] = useState<VaultIcon>('auto')
  const { submit, isPending, isError } = useNewEntry(onCreated)
  return (
    <VaultDialog
      title="New entry."
      tag="Vault_01"
      busy={isPending}
      onClose={onClose}
    >
      <form
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          if (!isPending && title.trim() && body.trim())
            void submit({ title: title.trim(), body, icon })
        }}
      >
        <fieldset disabled={isPending}>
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
          {isError && <p role="alert">Couldn’t save this entry. Try again.</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || !body.trim()}
              className="primary"
            >
              {isPending ? 'Saving…' : 'Add entry'} <Plus />
            </button>
          </div>
        </fieldset>
      </form>
    </VaultDialog>
  )
}
