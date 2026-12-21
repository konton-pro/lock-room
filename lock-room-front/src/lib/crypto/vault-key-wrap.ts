import { fromBase64, toBase64 } from '@/lib/crypto/encoding'

export type WrappedVaultKey = {
  wrappedVaultKey: string
  wrappedVaultKeyIv: string
}

const FORMAT_VERSION = 2
const INFO = new TextEncoder().encode('lock-room/v2/vault-key-wrap')

const additionalData = (accountId: string) =>
  new TextEncoder().encode(`lock-room:v${FORMAT_VERSION}:${accountId}`)

const fromBase64Url = (value: string) =>
  fromBase64(
    value.replace(/-/g, '+').replace(/_/g, '/') +
      '='.repeat((4 - (value.length % 4)) % 4),
  )

const deriveWrapKey = async (exportKey: string) => {
  const material = new Uint8Array(fromBase64Url(exportKey))
  const base = await crypto.subtle.importKey('raw', material, 'HKDF', false, [
    'deriveKey',
  ])
  material.fill(0)
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export const wrapVaultKey = async (
  exportKey: string,
  accountId: string,
  vaultKeyHex: string,
): Promise<WrappedVaultKey> => {
  const key = await deriveWrapKey(exportKey)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plaintext = new TextEncoder().encode(vaultKeyHex)
  try {
    const sealed = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: additionalData(accountId) },
      key,
      plaintext,
    )
    return {
      wrappedVaultKey: toBase64(sealed),
      wrappedVaultKeyIv: toBase64(iv.buffer),
    }
  } finally {
    plaintext.fill(0)
  }
}

export const unwrapVaultKey = async (
  exportKey: string,
  accountId: string,
  wrapped: WrappedVaultKey,
): Promise<string> => {
  const key = await deriveWrapKey(exportKey)
  const opened = new Uint8Array(
    await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: fromBase64(wrapped.wrappedVaultKeyIv),
        additionalData: additionalData(accountId),
      },
      key,
      fromBase64(wrapped.wrappedVaultKey),
    ),
  )
  try {
    return new TextDecoder().decode(opened)
  } finally {
    opened.fill(0)
  }
}
