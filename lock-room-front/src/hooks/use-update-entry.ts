import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { importRawKey } from '@/lib/crypto/keys'
import { encryptVaultField } from '@/lib/crypto/vault-crypto'
import { encryptHeader } from '@/lib/vault-header'
import type { VaultHeader } from '@/lib/vault-header'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

export type EntryEdit = VaultHeader & { body: string }

export function useUpdateEntry(id: string, onSaved: () => void) {
  const client = useQueryClient()
  return useMutation({
    // Header and body get fresh IVs on every edit; only ciphertext is sent.
    mutationFn: async ({ title, icon, body }: EntryEdit) => {
      const key = await importRawKey(vaultKeyStore.getKey() ?? '')
      const header = await encryptHeader({ title, icon }, key)
      const content = await encryptVaultField(body, key)
      const payload = {
        ...header,
        encryptedBody: content.ciphertext,
        clientIv: content.iv,
      }
      await vaultMutations.update().mutationFn({ id, payload })
      return { payload, body }
    },
    onSuccess: async ({ payload, body }) => {
      const { queryKey } = vaultQueries.list()
      await client.cancelQueries({ queryKey })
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
      client.setQueryData(['vault', 'body', id], body)
      void client.invalidateQueries({
        queryKey: vaultQueries.detail(id).queryKey,
      })
      onSaved()
    },
  })
}
