import { useState } from 'react'
import { Plus, Save, Star } from 'lucide-react'
import type {
  VaultHeader,
  VaultHeaderInput,
  VaultIcon,
} from '@/lib/vault-header'
import { IconPicker } from './entry-icon'
import { PasswordGenerator } from './password-generator'
import { TagEditor } from './tag-editor'
import { VaultDialog } from './vault-dialog'

export type EntryDraft = VaultHeader & { body: string }

type Props = {
  onClose: () => void
  submit: (draft: EntryDraft) => void
  initialBody?: string
  initialHeader?: VaultHeaderInput
  suggestedTags?: string[]
  isPending?: boolean
  isError?: boolean
  demo?: boolean
}
export function EntryDialog({
  onClose,
  submit,
  initialBody = '',
  initialHeader,
  suggestedTags = [],
  isPending = false,
  isError = false,
  demo = false,
}: Props) {
  const [title, setTitle] = useState(initialHeader?.title ?? '')
  const [body, setBody] = useState(initialBody)
  const [icon, setIcon] = useState<VaultIcon>(initialHeader?.icon ?? 'auto')
  const [favorite, setFavorite] = useState(Boolean(initialHeader?.favorite))
  const [tags, setTags] = useState<string[]>(
    initialHeader?.tags ? [...initialHeader.tags] : [],
  )
  return (
    <VaultDialog
      title={initialHeader ? 'Edit entry.' : 'New entry.'}
      tag={demo ? 'Demo vault' : 'Vault_01'}
      busy={isPending}
      onClose={onClose}
    >
      {demo && (
        <p>
          Use fictional data only. Changes disappear when you reload the page.
        </p>
      )}
      <form
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          if (!isPending && title.trim() && body.trim())
            submit({ title: title.trim(), body, icon, favorite, tags })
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
          <div className="favorite-field">
            <button
              type="button"
              className={
                favorite
                  ? 'ghost favorite-check active'
                  : 'ghost favorite-check'
              }
              aria-pressed={favorite}
              onClick={() => setFavorite((value) => !value)}
            >
              <Star />
              {favorite ? 'Favorited' : 'Mark as favorite'}
            </button>
          </div>
          <TagEditor
            tags={tags}
            onChange={setTags}
            suggestions={suggestedTags}
          />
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
          <PasswordGenerator onGenerate={setBody} rememberOptions={!demo} />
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
              {isPending
                ? 'Saving…'
                : initialHeader
                  ? 'Save changes'
                  : 'Add entry'}{' '}
              {initialHeader ? <Save /> : <Plus />}
            </button>
          </div>
        </fieldset>
      </form>
    </VaultDialog>
  )
}
