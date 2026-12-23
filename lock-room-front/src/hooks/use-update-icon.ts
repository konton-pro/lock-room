import { useUpdateHeader } from './use-update-header'

export function useUpdateIcon(id: string, onSaved: () => void) {
  return useUpdateHeader(id, onSaved)
}
