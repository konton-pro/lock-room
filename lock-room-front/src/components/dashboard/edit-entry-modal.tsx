import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Save, Star } from 'lucide-react'
import { useUpdateEntry } from '@/hooks/use-update-entry'
import {
  createVaultBodyQueryOptions,
  isDecryptFailure,
} from '@/hooks/vault-card-utils'
import { useI18n } from '@/lib/i18n'
import {
  ENTRY_TYPE_DEFAULT_ICON,
  convertEntryBodyType,
  hasEntryBodyContent,
  isDefaultIconForAnyType,
  parseVaultBody,
  serializeVaultBody,
} from '@/lib/vault-body'
import type { EntryType, VaultEntryBody } from '@/lib/vault-body'
import type { VaultHeader, VaultIcon } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { IconPicker } from './entry-icon'
import { EntryTypeFields } from './entry-type-fields'
import { TagEditor } from './tag-editor'
import { VaultDialog } from './vault-dialog'

type Props = {
  item: VaultListItem
  header: VaultHeader
  formattedId: string
  suggestedTags?: string[]
  onClose: () => void
}

export function EditEntryModal({
  item,
  header,
  formattedId,
  suggestedTags = [],
  onClose,
}: Props) {
  const { t } = useI18n()
  // The entry as it was opened, so a list refresh does not reset the form.
  const [opened] = useState(item)
  const bodyQuery = useQuery(createVaultBodyQueryOptions(opened))
  const loaded = bodyQuery.data
  const unavailable =
    bodyQuery.isError || (loaded !== undefined && isDecryptFailure(loaded))
  return (
    <VaultDialog
      tag={formattedId}
      title={t('entry.editTitle')}
      onClose={onClose}
    >
      {unavailable ? (
        <>
          <p role="alert">{t('entry.unavailableEdit')}</p>
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              {t('common.close')}
            </button>
          </div>
        </>
      ) : loaded === undefined ? (
        <p role="status">{t('common.loading')}</p>
      ) : (
        <EditEntryForm
          id={item.cuid}
          header={header}
          initialBody={loaded}
          suggestedTags={suggestedTags}
          onClose={onClose}
        />
      )}
    </VaultDialog>
  )
}

const sameTags = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((tag, index) => tag === b[index])

function EditEntryForm({
  id,
  header,
  initialBody,
  suggestedTags,
  onClose,
}: {
  id: string
  header: VaultHeader
  initialBody: string
  suggestedTags: string[]
  onClose: () => void
}) {
  const { t } = useI18n()
  const initialParsed = useMemo(
    () => parseVaultBody(initialBody),
    [initialBody],
  )
  const initialSerialized = useMemo(
    () => serializeVaultBody(initialParsed.entry),
    [initialParsed],
  )

  const [title, setTitle] = useState(header.title)
  const [icon, setIcon] = useState<VaultIcon>(header.icon)
  const [favorite, setFavorite] = useState(header.favorite)
  const [tags, setTags] = useState<string[]>(header.tags)
  const [entryBody, setEntryBody] = useState<VaultEntryBody>(
    initialParsed.entry,
  )
  const update = useUpdateEntry(id, onClose)

  const handleSelectType = (nextType: EntryType) => {
    setEntryBody((current) => convertEntryBodyType(current, nextType))
    if (isDefaultIconForAnyType(icon)) {
      setIcon(ENTRY_TYPE_DEFAULT_ICON[nextType])
    }
  }

  const serializedBody = serializeVaultBody(entryBody)
  const changed =
    title.trim() !== header.title ||
    icon !== header.icon ||
    favorite !== header.favorite ||
    !sameTags(tags, header.tags) ||
    serializedBody !== initialSerialized
  const valid = Boolean(title.trim()) && hasEntryBodyContent(entryBody)

  return (
    <form
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault()
        if (!update.isPending && valid && changed) {
          update.mutate({
            title: title.trim(),
            icon,
            favorite,
            tags,
            body: serializedBody,
          })
        }
      }}
    >
      <fieldset disabled={update.isPending}>
        <label>
          {t('entry.titleLabel')}
          <input
            value={title}
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
            required
            placeholder={t('entry.titlePlaceholder')}
          />
        </label>
        <EntryTypeFields
          value={entryBody}
          onChange={setEntryBody}
          onSelectType={handleSelectType}
        />
        <div className="entry-meta-section">
          <div className="entry-section-divider" aria-hidden="true">
            <span>[ {t('entry.metadata')} ]</span>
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
              {favorite ? t('entry.favorited') : t('entry.markFavorite')}
            </button>
          </div>
          <TagEditor
            tags={tags}
            onChange={setTags}
            suggestions={suggestedTags}
          />
        </div>
        {update.isError && <p role="alert">{t('entry.saveChangesError')}</p>}
        <div className="bottom">
          <button type="button" className="ghost" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={!valid || !changed}
            className="primary"
          >
            {update.isPending ? t('common.saving') : t('entry.saveChanges')}{' '}
            <Save />
          </button>
        </div>
      </fieldset>
    </form>
  )
}
