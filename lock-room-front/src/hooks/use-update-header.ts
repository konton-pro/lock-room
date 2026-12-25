import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { encryptHeader, normalizeTags } from '@/lib/vault-header'
import type { VaultHeader, VaultHeaderInput } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

export function useUpdateHeader(id: string, onSaved?: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: VaultHeaderInput) => {
      const key = vaultKeyStore.requireKey()
      const header: VaultHeader = {
        title: input.title,
        icon: input.icon,
        favorite: Boolean(input.favorite),
        tags: normalizeTags(input.tags),
        site: input.site,
      }
      const payload = await encryptHeader(header, key)
      await vaultMutations.updateHeader().mutationFn({ id, payload })
      return { payload, header }
    },
    onSuccess: async ({ payload, header }) => {
      const { queryKey } = vaultQueries.list()
      await client.cancelQueries({ queryKey })
      client.setQueryData(
        ['vault', 'title', id, payload.clientHeaderIv],
        header,
      )
      client.setQueryData<VaultListItem[]>(queryKey, (items) =>
        items?.map((item) =>
          item.cuid === id ? { ...item, ...payload } : item,
        ),
      )
      void client.invalidateQueries({
        queryKey: vaultQueries.detail(id).queryKey,
      })
      onSaved?.()
    },
  })
}
