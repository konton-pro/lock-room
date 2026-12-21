import { decrypt, encrypt } from './cipher'
import { fromBase64, toBase64 } from './encoding'
import { deriveKeyFromPassword } from './keys'
import type { LoginResponse } from '@/types/auth'

export type WrappedMasterKey = Omit<LoginResponse, 'name' | 'vaultVersion'>

export async function unwrapMasterKey(
  data: WrappedMasterKey,
  password: string,
) {
  const wrapKey = await deriveKeyFromPassword(
    password,
    fromBase64(data.masterKeySalt),
  )
  const bytes = await decrypt(
    data.encryptedMasterKey,
    data.masterKeyIv,
    data.masterKeyTag,
    wrapKey,
  )
  try {
    return new TextDecoder().decode(bytes)
  } finally {
    new Uint8Array(bytes).fill(0)
  }
}

export async function wrapMasterKey(
  masterKey: string,
  password: string,
): Promise<WrappedMasterKey> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const wrapKey = await deriveKeyFromPassword(password, salt.buffer)
  const bytes = new TextEncoder().encode(masterKey)
  try {
    const { encrypted, iv, tag } = await encrypt(bytes.buffer, wrapKey)
    return {
      encryptedMasterKey: encrypted,
      masterKeyIv: iv,
      masterKeyTag: tag,
      masterKeySalt: toBase64(salt.buffer),
    }
  } finally {
    bytes.fill(0)
  }
}
