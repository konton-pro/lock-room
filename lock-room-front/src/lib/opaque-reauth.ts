import { opaqueClient } from '@/lib/crypto/opaque'
import { InvalidCredentialsError } from '@/lib/opaque-sign-in'
import { finishReauth, startReauth } from '@/services/opaque-auth'

export type OpaqueReauth = {
  reauthId: string
  exportKey: string
  registrationRecord: string
  newExportKey: string
}

const provePassword = async (
  password: string,
  registrationRequest?: string,
) => {
  const login = await opaqueClient.startLogin(password)
  const started = await startReauth(login.startLoginRequest)
  const result = await opaqueClient.finishLogin(
    login.clientLoginState,
    started.loginResponse,
    password,
  )
  if (!result) throw new InvalidCredentialsError()
  const finished = await finishReauth({
    flowId: started.flowId,
    finishLoginRequest: result.finishLoginRequest,
    registrationRequest,
  })
  return { ...finished, exportKey: result.exportKey }
}

/** Proves the master password and returns the id of the verified proof. */
export const confirmPassword = async (password: string): Promise<string> =>
  (await provePassword(password)).reauthId

export const reauthenticate = async (
  currentPassword: string,
  newPassword: string,
): Promise<OpaqueReauth> => {
  const registration = await opaqueClient.startRegistration(newPassword)
  const finished = await provePassword(
    currentPassword,
    registration.registrationRequest,
  )
  if (!finished.registrationResponse)
    throw new Error('Missing registration response')
  const next = await opaqueClient.finishRegistration(
    registration.clientRegistrationState,
    finished.registrationResponse,
    newPassword,
  )
  return {
    reauthId: finished.reauthId,
    exportKey: finished.exportKey,
    registrationRecord: next.registrationRecord,
    newExportKey: next.exportKey,
  }
}
