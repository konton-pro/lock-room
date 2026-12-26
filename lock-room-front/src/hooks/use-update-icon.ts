import { useUpdateHeader } from './use-update-header'
import type { VaultHeader } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'

export function useUpdateIcon(
  item: VaultListItem,
  header: VaultHeader,
  onSaved: () => void,
) {
  return useUpdateHeader(item, header, onSaved)
}
