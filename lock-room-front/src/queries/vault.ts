import {
  listVaultItems,
  getVaultItem,
  createVaultItem,
  deleteVaultItem,
  updateVaultHeader,
  updateVaultItem,
} from '@/services/vault'
import type {
  CreateVaultPayload,
  UpdateHeaderPayload,
  UpdateVaultPayload,
} from '@/services/vault'

export const vaultQueries = {
  list: () => ({
    queryKey: ['vault', 'list'] as const,
    queryFn: listVaultItems,
  }),
  detail: (id: string) => ({
    queryKey: ['vault', 'detail', id] as const,
    queryFn: () => getVaultItem(id),
  }),
}

export const vaultMutations = {
  updateHeader: () => ({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateHeaderPayload
    }) => updateVaultHeader(id, payload),
  }),
  update: () => ({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateVaultPayload
    }) => updateVaultItem(id, payload),
  }),
  create: () => ({
    mutationFn: (payload: CreateVaultPayload) => createVaultItem(payload),
  }),
  delete: () => ({
    mutationFn: (id: string) => deleteVaultItem(id),
  }),
}
