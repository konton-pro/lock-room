import { http, protectedRouteOptions } from '@/lib/http'
import type { WrappedMasterKey } from '@/lib/crypto/master-key'
import type { WrappedVaultKey } from '@/lib/crypto/vault-key-wrap'
import type { VaultItem, UpdateVaultPayload } from './vault'

const path = 'auth/change-password'
const options = {
  ...protectedRouteOptions({ suppressUnauthorizedRedirect: true }),
  retry: 0,
  timeout: 120_000,
}

export type ChangeId = { changeId: string; previousVersion: string | null }
export type Snapshot = WrappedMasterKey &
  ChangeId & {
    entries: Array<VaultItem & { version: string }>
  }
export type OpaqueSnapshot = WrappedVaultKey &
  ChangeId & {
    entries: Array<VaultItem & { version: string }>
  }
export type VaultRotation = {
  changeId: string
  recoveryKeyHash: string
  recoveryEncryptedPayload: string
  recoveryIv: string
  recoveryTag: string
  entries: Array<{ cuid: string; version: string; data: UpdateVaultPayload }>
}
export type PasswordChange = WrappedMasterKey &
  VaultRotation & {
    currentPassword: string
    newPassword: string
  }
export type OpaquePasswordChange = WrappedVaultKey &
  VaultRotation & {
    reauthId: string
    registrationRecord: string
  }

export const prepareChange = (currentPassword: string) =>
  http
    .post(path + '/prepare', { ...options, json: { currentPassword } })
    .json<Snapshot>()

export async function submitChange(payload: PasswordChange) {
  const response = await http.post(path, { ...options, json: payload })
  if (response.status !== 204) throw new Error('Unconfirmed password change')
}

export const resolveChange = (id: ChangeId) =>
  http
    .post(path + '/status', { ...options, json: id })
    .json<{ status: unknown }>()

export const prepareOpaqueChange = (reauthId: string) =>
  http
    .post('v2/' + path + '/prepare', { ...options, json: { reauthId } })
    .json<OpaqueSnapshot>()

export async function submitOpaqueChange(payload: OpaquePasswordChange) {
  const response = await http.post('v2/' + path, { ...options, json: payload })
  if (response.status !== 204) throw new Error('Unconfirmed password change')
}
