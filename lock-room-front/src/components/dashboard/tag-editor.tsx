import { useState } from 'react'
import { Plus, X } from 'lucide-react'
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
        Tags <span>{tags.length ? `${tags.length} added` : 'Optional'}</span>
      </legend>
      {tags.length > 0 && (
        <div className="tag-list">
          {tags.map((tag) => (
            <span key={tag} className="tag-chip">
              <span>#{tag}</span>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                title={`Remove tag ${tag}`}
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
          placeholder="Add tag (e.g. work, finance)"
          aria-label="New tag"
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
          aria-label="Add tag"
          disabled={!draft.trim()}
          onClick={() => addTag(draft)}
        >
          <Plus />
          Add
        </button>
      </div>
      {unusedSuggestions.length > 0 && (
        <div className="tag-suggestions" aria-label="Suggested tags">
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
