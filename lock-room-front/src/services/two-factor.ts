import { http, protectedRouteOptions } from '@/lib/http'
import type { TwoFactorLoginResponse } from '@/types/auth'
import type {
  BackupCodesResponse,
  TwoFactorSetup,
  TwoFactorStatus,
} from '@/types/two-factor'

const BASE_PATH = 'v2/auth/two-factor'

export const verifyLoginCode = (flowId: string, code: string) =>
  http
    .post('v2/auth/login/two-factor', { json: { flowId, code } })
    .json<TwoFactorLoginResponse>()

export const getTwoFactorStatus = () =>
  http.get(BASE_PATH, protectedRouteOptions()).json<TwoFactorStatus>()

export const startTwoFactorSetup = (reauthId: string) =>
  http
    .post(`${BASE_PATH}/setup`, {
      ...protectedRouteOptions(),
      json: { reauthId },
    })
    .json<TwoFactorSetup>()

export const enableTwoFactor = (code: string) =>
  http
    .post(`${BASE_PATH}/enable`, { ...protectedRouteOptions(), json: { code } })
    .json<BackupCodesResponse>()

export const replaceBackupCodes = (code: string) =>
  http
    .post(`${BASE_PATH}/backup-codes`, {
      ...protectedRouteOptions(),
      json: { code },
    })
    .json<BackupCodesResponse>()

export const disableTwoFactor = (code: string) =>
  http
    .post(`${BASE_PATH}/disable`, {
      ...protectedRouteOptions(),
      json: { code },
    })
    .then(() => undefined)
