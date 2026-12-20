import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { importRawKey } from '@/lib/crypto/keys'
import { encryptHeader } from '@/lib/vault-header'
import type { VaultHeader } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

export function useUpdateIcon(id: string, onSaved: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (header: VaultHeader) => {
      const key = await importRawKey(vaultKeyStore.getKey() ?? '')
      const payload = await encryptHeader(header, key)
      await vaultMutations.updateHeader().mutationFn({ id, payload })
      return payload
    },
    onSuccess: async (payload) => {
      const { queryKey } = vaultQueries.list()
      await client.cancelQueries({ queryKey })
      client.setQueryData<VaultListItem[]>(queryKey, (items) =>
        items?.map((item) =>
          item.cuid === id ? { ...item, ...payload } : item,
        ),
      )
      void client.invalidateQueries({
        queryKey: vaultQueries.detail(id).queryKey,
      })
      onSaved()
    },
  })
}
