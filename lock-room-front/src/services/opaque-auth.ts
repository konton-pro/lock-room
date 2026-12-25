import { http, protectedRouteOptions } from '@/lib/http'
import type {
  LoginFinishResponse,
  LoginStartResponse,
  OpaqueRegisterPayload,
  ReauthFinishResponse,
  RegisterResponse,
  RegistrationStartResponse,
  UpgradeVerifyPayload,
} from '@/types/auth'
import type { OpaqueRecoveryResetPayload } from '@/types/recovery'

const sessionOptions = () => ({
  ...protectedRouteOptions({ suppressUnauthorizedRedirect: true }),
  retry: 0,
})

export const startRegistration = (email: string, registrationRequest: string) =>
  http
    .post('v2/auth/register/start', { json: { email, registrationRequest } })
    .json<RegistrationStartResponse>()

export const finishRegistration = (payload: OpaqueRegisterPayload) =>
  http
    .post('v2/auth/register/finish', { json: payload })
    .json<RegisterResponse>()

export const startLogin = (email: string, startLoginRequest: string) =>
  http
    .post('v2/auth/login/start', { json: { email, startLoginRequest } })
    .json<LoginStartResponse>()

export const finishLogin = (flowId: string, finishLoginRequest: string) =>
  http
    .post('v2/auth/login/finish', {
      credentials: 'include',
      json: { flowId, finishLoginRequest },
    })
    .json<LoginFinishResponse>()

export const startUpgrade = (registrationRequest: string) =>
  http
    .post('v2/auth/upgrade/start', {
      ...sessionOptions(),
      json: { registrationRequest },
    })
    .json<RegistrationStartResponse>()

export const verifyUpgrade = (payload: UpgradeVerifyPayload) =>
  http
    .post('v2/auth/upgrade/verify', { ...sessionOptions(), json: payload })
    .json<{ loginResponse: string }>()

export const commitUpgrade = (flowId: string, finishLoginRequest: string) =>
  http
    .post('v2/auth/upgrade/commit', {
      ...sessionOptions(),
      json: { flowId, finishLoginRequest },
    })
    .then(() => undefined)

export const upgradeStatus = () =>
  http
    .post('v2/auth/upgrade/status', sessionOptions())
    .json<{ status: 'committed' | 'pending' }>()

export const startReauth = (startLoginRequest: string) =>
  http
    .post('v2/auth/reauth/start', {
      ...sessionOptions(),
      json: { startLoginRequest },
    })
    .json<{ flowId: string; loginResponse: string }>()

export const finishReauth = (body: {
  flowId: string
  finishLoginRequest: string
  registrationRequest?: string
}) =>
  http
    .post('v2/auth/reauth/finish', { ...sessionOptions(), json: body })
    .json<ReauthFinishResponse>()

export const startRecoveryReset = (body: {
  email: string
  recoveryKeyHash: string
  registrationRequest: string
}) =>
  http
    .post('v2/recovery/reset/start', { json: body })
    .json<RegistrationStartResponse>()

export const finishRecoveryReset = (payload: OpaqueRecoveryResetPayload) =>
  http.post('v2/recovery/reset/finish', { json: payload }).then(() => undefined)
