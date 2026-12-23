import { fromBase64, toBase64 } from './crypto/encoding'
import {
  deleteVaultIdbRecord,
  readVaultIdbRecord,
  writeVaultIdbRecord,
} from './vault-key-persistence'

export const PIN_MIN_LENGTH = 4
export const PIN_MAX_LENGTH = 8
export const PIN_MAX_ATTEMPTS = 5
export const PIN_PBKDF2_ITERATIONS = 310_000

const PIN_RECORD_KEY = 'pin'
const PIN_VERSION_STORAGE = 'lock-room:vault-version'
const PIN_AAD = new TextEncoder().encode('lock-room:pin:v1')

export type PinUnlockRecord = {
  v: 1
  encryptedVaultKey: string
  iv: string
  salt: string
  version: string | null
  accountId: string | null
  authVersion: 1 | 2
  name: string | null
  failedAttempts: number
}

export type PinUnlockAttemptResult =
  | { status: 'unlocked'; vaultKeyHex: string; record: PinUnlockRecord }
  | { status: 'invalid'; remainingAttempts: number }
  | { status: 'exhausted' }
  | { status: 'missing' }

export const isValidPin = (pin: string): boolean =>
  new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin)

const readStoredVersion = (): string | null => {
  try {
    return localStorage.getItem(PIN_VERSION_STORAGE)
  } catch {
    return null
  }
}

async function derivePinKey(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
): Promise<CryptoKey> {
  const encoded = new TextEncoder().encode(pin)
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoded,
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  encoded.fill(0)

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PIN_PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptVaultKeyWithPin(
  vaultKeyHex: string,
  pin: string,
): Promise<{ encryptedVaultKey: string; iv: string; salt: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const pinKey = await derivePinKey(pin, salt)
  const plaintext = new TextEncoder().encode(vaultKeyHex)

  try {
    const sealed = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: PIN_AAD },
      pinKey,
      plaintext,
    )
    return {
      encryptedVaultKey: toBase64(sealed),
      iv: toBase64(iv.buffer),
      salt: toBase64(salt.buffer),
    }
  } finally {
    plaintext.fill(0)
  }
}

export async function decryptVaultKeyWithPin(
  payload: Pick<PinUnlockRecord, 'encryptedVaultKey' | 'iv' | 'salt'>,
  pin: string,
): Promise<string | null> {
  try {
    const salt = new Uint8Array(fromBase64(payload.salt))
    const iv = new Uint8Array(fromBase64(payload.iv))
    const pinKey = await derivePinKey(pin, salt)
    const opened = new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: PIN_AAD },
        pinKey,
        fromBase64(payload.encryptedVaultKey),
      ),
    )
    try {
      return new TextDecoder().decode(opened)
    } finally {
      opened.fill(0)
    }
  } catch {
    return null
  }
}

export async function savePinUnlockRecord(
  record: PinUnlockRecord,
): Promise<void> {
  await writeVaultIdbRecord(PIN_RECORD_KEY, record)
}

export async function clearPinUnlockRecord(): Promise<void> {
  await deleteVaultIdbRecord(PIN_RECORD_KEY)
}

export async function loadPinUnlockRecord(): Promise<PinUnlockRecord | null> {
  const raw = await readVaultIdbRecord(PIN_RECORD_KEY)
  if (!raw || typeof raw !== 'object') return null

  const candidate = raw as Partial<PinUnlockRecord>
  if (
    candidate.v !== 1 ||
    typeof candidate.encryptedVaultKey !== 'string' ||
    typeof candidate.iv !== 'string' ||
    typeof candidate.salt !== 'string' ||
    typeof candidate.failedAttempts !== 'number'
  ) {
    return null
  }

  const storedVersion = readStoredVersion()
  if (
    storedVersion &&
    typeof candidate.version === 'string' &&
    storedVersion !== candidate.version
  ) {
    await clearPinUnlockRecord()
    return null
  }

  if (candidate.failedAttempts >= PIN_MAX_ATTEMPTS) {
    await clearPinUnlockRecord()
    return null
  }

  return {
    v: 1,
    encryptedVaultKey: candidate.encryptedVaultKey,
    iv: candidate.iv,
    salt: candidate.salt,
    version: typeof candidate.version === 'string' ? candidate.version : null,
    accountId:
      typeof candidate.accountId === 'string' ? candidate.accountId : null,
    authVersion: candidate.authVersion === 1 ? 1 : 2,
    name: typeof candidate.name === 'string' ? candidate.name : null,
    failedAttempts: candidate.failedAttempts,
  }
}

export async function hasPinUnlockRecord(): Promise<boolean> {
  return (await loadPinUnlockRecord()) !== null
}

export async function attemptPinUnlock(
  pin: string,
): Promise<PinUnlockAttemptResult> {
  const record = await loadPinUnlockRecord()
  if (!record) return { status: 'missing' }

  const vaultKeyHex = await decryptVaultKeyWithPin(record, pin)
  if (vaultKeyHex !== null) {
    const resetRecord: PinUnlockRecord = { ...record, failedAttempts: 0 }
    if (record.failedAttempts > 0) {
      await savePinUnlockRecord(resetRecord)
    }
    return { status: 'unlocked', vaultKeyHex, record: resetRecord }
  }

  const nextAttempts = record.failedAttempts + 1
  if (nextAttempts >= PIN_MAX_ATTEMPTS) {
    await clearPinUnlockRecord()
    return { status: 'exhausted' }
  }

  await savePinUnlockRecord({ ...record, failedAttempts: nextAttempts })
  return {
    status: 'invalid',
    remainingAttempts: PIN_MAX_ATTEMPTS - nextAttempts,
  }
}
