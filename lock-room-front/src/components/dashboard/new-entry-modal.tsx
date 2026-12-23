import { useNewEntry } from '@/hooks/use-new-entry'
import { EntryDialog } from './entry-dialog'

export function NewEntryModal({
  onClose,
  onCreated,
  initialBody = '',
  suggestedTags = [],
}: {
  onClose: () => void
  onCreated: () => void
  initialBody?: string
  suggestedTags?: string[]
}) {
  const creation = useNewEntry(onCreated)
  return (
    <EntryDialog
      onClose={onClose}
      initialBody={initialBody}
      suggestedTags={suggestedTags}
      {...creation}
    />
  )
}
