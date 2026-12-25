import { HTTPError } from 'ky'
import { opaqueClient } from '@/lib/crypto/opaque'
import { unwrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import { finishLogin, startLogin } from '@/services/opaque-auth'
import { verifyLoginCode } from '@/services/two-factor'
import { vaultKeyStore } from '@/stores/vault-key-store'
import type { OpaqueLoginResponse } from '@/types/auth'

export class InvalidCredentialsError extends Error {}

/** Opens the vault and returns how many wrong codes came from elsewhere. */
export type VerifyCode = (code: string) => Promise<number>

type SignInResult = {
  legacy: boolean
  /** Present when the account needs a two-factor code to finish. */
  verifyCode?: VerifyCode
}

const openVault = async (exportKey: string, session: OpaqueLoginResponse) => {
  const vaultKeyHex = await unwrapVaultKey(
    exportKey,
    session.accountId,
    session,
  )
  await vaultKeyStore.unlock(vaultKeyHex, {
    version: session.vaultVersion,
    accountId: session.accountId,
    authVersion: 2,
    name: session.name,
  })
}

const codeVerifier = (exportKey: string, flowId: string): VerifyCode => {
  let ownMistakes = 0
  return async (code) => {
    try {
      const { failedCodes, ...session } = await verifyLoginCode(flowId, code)
      await openVault(exportKey, session)
      return Math.max(0, failedCodes - ownMistakes)
    } catch (error) {
      if (error instanceof HTTPError && error.response.status === 403)
        ownMistakes++
      throw error
    }
  }
}

export const signInWithOpaque = async (
  email: string,
  password: string,
): Promise<SignInResult> => {
  const { clientLoginState, startLoginRequest } =
    await opaqueClient.startLogin(password)
  const started = await startLogin(email, startLoginRequest)
  if (started.legacy) return { legacy: true }
  const result = await opaqueClient.finishLogin(
    clientLoginState,
    started.loginResponse,
    password,
  )
  if (!result) throw new InvalidCredentialsError()
  const session = await finishLogin(started.flowId, result.finishLoginRequest)
  if ('twoFactorRequired' in session)
    return {
      legacy: false,
      verifyCode: codeVerifier(result.exportKey, session.flowId),
    }
  await openVault(result.exportKey, session)
  return { legacy: false }
}
