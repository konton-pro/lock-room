import { opaqueClient } from '@/lib/crypto/opaque'
import { InvalidCredentialsError } from '@/lib/opaque-sign-in'
import { finishReauth, startReauth } from '@/services/opaque-auth'

export type OpaqueReauth = {
  reauthId: string
  exportKey: string
  registrationRecord: string
  newExportKey: string
}

export const reauthenticate = async (
  currentPassword: string,
  newPassword: string,
): Promise<OpaqueReauth> => {
  const login = await opaqueClient.startLogin(currentPassword)
  const registration = await opaqueClient.startRegistration(newPassword)
  const started = await startReauth(login.startLoginRequest)
  const result = await opaqueClient.finishLogin(
    login.clientLoginState,
    started.loginResponse,
    currentPassword,
  )
  if (!result) throw new InvalidCredentialsError()
  const finished = await finishReauth({
    flowId: started.flowId,
    finishLoginRequest: result.finishLoginRequest,
    registrationRequest: registration.registrationRequest,
  })
  const next = await opaqueClient.finishRegistration(
    registration.clientRegistrationState,
    finished.registrationResponse,
    newPassword,
  )
  return {
    reauthId: finished.reauthId,
    exportKey: result.exportKey,
    registrationRecord: next.registrationRecord,
    newExportKey: next.exportKey,
  }
}
