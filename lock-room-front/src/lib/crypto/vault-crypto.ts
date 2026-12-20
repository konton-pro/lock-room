import { importRawKey } from '@/lib/crypto/keys'
import { fromBase64, toBase64 } from '@/lib/crypto/encoding'

export const encryptVaultField = async (text: string, key: CryptoKey) => {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    key,
    new TextEncoder().encode(text),
  )
  return { ciphertext: toBase64(ciphertext), iv: toBase64(iv.buffer) }
}

export const decryptVaultField = async (
  encryptedBase64: string,
  clientIvBase64: string,
  masterKeyHex: string,
): Promise<string> => {
  const key = await importRawKey(masterKeyHex)
  const iv = fromBase64(clientIvBase64)
  const combined = fromBase64(encryptedBase64)
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    key,
    combined,
  )
  return new TextDecoder().decode(plaintext)
}
