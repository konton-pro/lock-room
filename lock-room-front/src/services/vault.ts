import { http, protectedRouteOptions } from '@/lib/http'

export type VaultListItem = {
  cuid: string
  encryptedHeader: string
  clientIv: string
  clientHeaderIv?: string
  createdAt: string
}

export type VaultItem = VaultListItem & { encryptedBody: string }

export type VaultHeaderPayload = {
  encryptedHeader: string
  clientHeaderIv: string
}

export type UpdateHeaderPayload = VaultHeaderPayload & {
  /** Fails with 409 if the saved header no longer has this IV. */
  expectedHeaderIv?: string
}

export type CreateVaultPayload = VaultHeaderPayload & {
  encryptedBody: string
  clientIv: string
}

export type UpdateVaultPayload = CreateVaultPayload

export const listVaultItems = (): Promise<VaultListItem[]> =>
  http.get('vault', protectedRouteOptions()).json<VaultListItem[]>()

export const getVaultItem = (
  id: string,
  options?: { retry: number },
): Promise<VaultItem> =>
  http
    .get(`vault/${id}`, { ...protectedRouteOptions(), ...options })
    .json<VaultItem>()

export const createVaultItem = (
  payload: CreateVaultPayload,
): Promise<{ cuid: string }> =>
  http
    .post('vault', { ...protectedRouteOptions(), json: payload })
    .json<{ cuid: string }>()

export const updateVaultItem = (
  id: string,
  payload: UpdateVaultPayload,
): Promise<void> =>
  http
    .patch(`vault/${id}`, { ...protectedRouteOptions(), json: payload })
    .then(() => undefined)

export const deleteVaultItem = (id: string): Promise<void> =>
  http.delete(`vault/${id}`, protectedRouteOptions()).then(() => undefined)

export const updateVaultHeader = (
  id: string,
  payload: UpdateHeaderPayload,
): Promise<void> =>
  http
    .patch(`vault/${id}/header`, { ...protectedRouteOptions(), json: payload })
    .then(() => undefined)
