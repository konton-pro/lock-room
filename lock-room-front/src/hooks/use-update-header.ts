import { useMutation, useQueryClient } from '@tanstack/react-query'
import { HTTPError } from 'ky'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import {
  encryptHeader,
  headerIv,
  normalizeTags,
  parseHeader,
} from '@/lib/vault-header'
import type { VaultHeader } from '@/lib/vault-header'
import { getVaultItem } from '@/services/vault'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

export type HeaderChange = Partial<Omit<VaultHeader, 'site'>>

export function useUpdateHeader(
  item: VaultListItem,
  header: VaultHeader | undefined,
  onSaved?: () => void,
) {
  const id = item.cuid
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (change: HeaderChange) => {
      const key = vaultKeyStore.requireKey()
      if (!header) throw new Error('Header is not loaded')

      const save = async (current: VaultListItem, saved: VaultHeader) => {
        const next: VaultHeader = { ...saved, ...change }
        next.tags = normalizeTags(next.tags)
        const payload = await encryptHeader(next, key)
        await vaultMutations.updateHeader().mutationFn({
          id,
          payload: { ...payload, expectedHeaderIv: headerIv(current) },
        })
        return { item: { ...current, ...payload }, header: next }
      }

      try {
        return await save(item, header)
      } catch (cause) {
        if (!(cause instanceof HTTPError) || cause.response.status !== 409)
          throw cause
        // Edited elsewhere. Make only this change on top of that edit.
        const { encryptedBody: _, ...latest } = await getVaultItem(id)
        const text = await decryptVaultField(
          latest.encryptedHeader,
          headerIv(latest),
          key,
        )
        return save(latest, parseHeader(text, !latest.clientHeaderIv))
      }
    },
    onSuccess: async ({ item: saved, header: next }) => {
      const { queryKey } = vaultQueries.list()
      await client.cancelQueries({ queryKey })
      client.setQueryData(['vault', 'title', id, saved.clientHeaderIv], next)
      client.setQueryData<VaultListItem[]>(queryKey, (items) =>
        items?.map((current) =>
          current.cuid === id ? { ...current, ...saved } : current,
        ),
      )
      void client.invalidateQueries({
        queryKey: vaultQueries.detail(id).queryKey,
      })
      onSaved?.()
    },
  })
}
