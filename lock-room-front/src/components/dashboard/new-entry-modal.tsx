import { useNewEntry } from '@/hooks/use-new-entry'
import { EntryDialog } from './entry-dialog'

export function NewEntryModal({
  onClose,
  onCreated,
  initialBody = '',
}: {
  onClose: () => void
  onCreated: () => void
  initialBody?: string
}) {
  const creation = useNewEntry(onCreated)
  return (
    <EntryDialog onClose={onClose} initialBody={initialBody} {...creation} />
  )
}
