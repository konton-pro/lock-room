import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { encryptVaultField } from '@/lib/crypto/vault-crypto'
import { getLoginSite } from '@/lib/vault-body'
import { encryptHeader, normalizeTags } from '@/lib/vault-header'
import type { VaultHeader, VaultHeaderInput } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

export type EntryEdit = VaultHeaderInput & { body: string }

export function useUpdateEntry(id: string, onSaved: () => void) {
  const client = useQueryClient()
  return useMutation({
    // Header and body get fresh IVs on every edit; only ciphertext is sent.
    mutationFn: async ({ title, icon, favorite, tags, body }: EntryEdit) => {
      const key = vaultKeyStore.requireKey()
      const nextHeader: VaultHeader = {
        title,
        icon,
        favorite: Boolean(favorite),
        tags: normalizeTags(tags),
        site: getLoginSite(body),
      }
      const header = await encryptHeader(nextHeader, key)
      const content = await encryptVaultField(body, key)
      const payload = {
        ...header,
        encryptedBody: content.ciphertext,
        clientIv: content.iv,
      }
      await vaultMutations.update().mutationFn({ id, payload })
      return { payload, body, header: nextHeader }
    },
    onSuccess: async ({ payload, body, header }) => {
      const { queryKey } = vaultQueries.list()
      await client.cancelQueries({ queryKey })
      client.setQueryData(
        ['vault', 'title', id, payload.clientHeaderIv],
        header,
      )
      client.setQueryData(['vault', 'body', id, payload.clientIv], body)
      client.setQueryData<VaultListItem[]>(queryKey, (items) =>
        items?.map((item) =>
          item.cuid === id
            ? {
                ...item,
                encryptedHeader: payload.encryptedHeader,
                clientHeaderIv: payload.clientHeaderIv,
                clientIv: payload.clientIv,
              }
            : item,
        ),
      )
      void client.invalidateQueries({
        queryKey: vaultQueries.detail(id).queryKey,
      })
      onSaved()
    },
  })
}
