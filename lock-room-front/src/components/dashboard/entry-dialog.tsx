import { useState } from 'react'
import { Plus, Save, Star } from 'lucide-react'
import {
  ENTRY_TYPE_DEFAULT_ICON,
  convertEntryBodyType,
  createEmptyEntryBody,
  hasEntryBodyContent,
  isDefaultIconForAnyType,
  parseVaultBody,
  serializeVaultBody,
} from '@/lib/vault-body'
import type { EntryType, VaultEntryBody } from '@/lib/vault-body'
import type {
  VaultHeader,
  VaultHeaderInput,
  VaultIcon,
} from '@/lib/vault-header'
import { IconPicker } from './entry-icon'
import { EntryTypeFields } from './entry-type-fields'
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

function getInitialEntryBody(
  initialBody: string,
  hasHeader: boolean,
): VaultEntryBody {
  if (hasHeader || initialBody.trim().length > 0) {
    return parseVaultBody(initialBody).entry
  }
  return createEmptyEntryBody('login')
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
  const [entryBody, setEntryBody] = useState<VaultEntryBody>(() =>
    getInitialEntryBody(initialBody, Boolean(initialHeader)),
  )
  const [title, setTitle] = useState(initialHeader?.title ?? '')
  const [icon, setIcon] = useState<VaultIcon>(
    initialHeader?.icon ?? ENTRY_TYPE_DEFAULT_ICON[entryBody.type],
  )
  const [favorite, setFavorite] = useState(Boolean(initialHeader?.favorite))
  const [tags, setTags] = useState<string[]>(
    initialHeader?.tags ? [...initialHeader.tags] : [],
  )

  const handleSelectType = (nextType: EntryType) => {
    setEntryBody((current) => convertEntryBodyType(current, nextType))
    if (isDefaultIconForAnyType(icon)) {
      setIcon(ENTRY_TYPE_DEFAULT_ICON[nextType])
    }
  }

  const valid = Boolean(title.trim()) && hasEntryBodyContent(entryBody)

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
          if (!isPending && valid) {
            submit({
              title: title.trim(),
              body: serializeVaultBody(entryBody),
              icon,
              favorite,
              tags,
            })
          }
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
          <EntryTypeFields
            value={entryBody}
            onChange={setEntryBody}
            onSelectType={handleSelectType}
            rememberGeneratorOptions={!demo}
          />
          <div className="entry-meta-section">
            <div className="entry-section-divider" aria-hidden="true">
              <span>[ Metadata ]</span>
            </div>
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
          </div>
          {isError && <p role="alert">Couldn’t save this entry. Try again.</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={!valid} className="primary">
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
