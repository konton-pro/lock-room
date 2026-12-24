import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { normalizeTag, normalizeTags } from '@/lib/vault-header'

type Props = {
  tags: string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
  compact?: boolean
  suggestions?: string[]
}

export function TagEditor({
  tags,
  onChange,
  disabled = false,
  compact = false,
  suggestions = [],
}: Props) {
  const { t, tPlural } = useI18n()
  const [draft, setDraft] = useState('')

  const addTag = (raw: string) => {
    const clean = normalizeTag(raw)
    if (!clean) return
    const next = normalizeTags([...tags, clean])
    if (next.length !== tags.length) onChange(next)
    setDraft('')
  }

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((tag) => tag !== tagToRemove))
  }

  const existingKeys = new Set(tags.map((tag) => tag.toLocaleLowerCase()))
  const unusedSuggestions = suggestions.filter(
    (suggestion) => !existingKeys.has(suggestion.toLocaleLowerCase()),
  )

  return (
    <fieldset
      className={compact ? 'tag-editor compact' : 'tag-editor'}
      disabled={disabled}
    >
      <legend>
        {t('entries.tags')}{' '}
        <span>
          {tags.length
            ? tPlural('tags.added', tags.length)
            : t('tags.optional')}
        </span>
      </legend>
      {tags.length > 0 && (
        <div className="tag-list">
          {tags.map((tag) => (
            <span key={tag} className="tag-chip">
              <span>#{tag}</span>
              <button
                type="button"
                aria-label={t('tags.removeAria', { tag })}
                title={t('tags.removeAria', { tag })}
                onClick={() => removeTag(tag)}
              >
                <X />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="tag-input-row">
        <input
          type="text"
          value={draft}
          placeholder={t('tags.placeholder')}
          aria-label={t('tags.newTagAria')}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              if (!draft.trim()) return
              event.preventDefault()
              addTag(draft)
            }
          }}
        />
        <button
          type="button"
          className="ghost tag-add"
          aria-label={t('tags.addAria')}
          disabled={!draft.trim()}
          onClick={() => addTag(draft)}
        >
          <Plus />
          {t('tags.add')}
        </button>
      </div>
      {unusedSuggestions.length > 0 && (
        <div className="tag-suggestions" aria-label={t('tags.suggestedAria')}>
          {unusedSuggestions.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="tag-suggestion"
              onClick={() => addTag(suggestion)}
            >
              +{suggestion}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  )
}
