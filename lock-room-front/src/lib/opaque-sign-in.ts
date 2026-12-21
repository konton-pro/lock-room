import { opaqueClient } from '@/lib/crypto/opaque'
import { unwrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import { finishLogin, startLogin } from '@/services/opaque-auth'
import { authStore } from '@/stores/auth-store'
import { vaultKeyStore } from '@/stores/vault-key-store'

export class InvalidCredentialsError extends Error {}

export const signInWithOpaque = async (
  email: string,
  password: string,
): Promise<{ legacy: boolean }> => {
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
  const vaultKeyHex = await unwrapVaultKey(
    result.exportKey,
    session.accountId,
    session,
  )
  await vaultKeyStore.unlock(vaultKeyHex, {
    version: session.vaultVersion,
    accountId: session.accountId,
    authVersion: 2,
  })
  authStore.setName(session.name)
  return { legacy: false }
}
