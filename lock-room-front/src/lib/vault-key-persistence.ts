import type { AutoLockMinutes } from './auto-lock'

const DB_NAME = 'lock-room-vault'
const DB_VERSION = 1
const STORE_NAME = 'session'
const ACTIVE_RECORD_KEY = 'active'

export type WrappedKeyEnvelope = {
  ciphertext: string
  iv: string
}

export type PersistedVaultSession = {
  key: CryptoKey
  wrapKey?: CryptoKey | null
  wrappedKey?: WrappedKeyEnvelope | null
  version: string | null
  accountId: string | null
  authVersion: 1 | 2
  name: string | null
  lastActivityAt: number
}

const getIndexedDb = (): IDBFactory | null => {
  if (typeof indexedDB === 'undefined') return null
  return indexedDB
}

function openDatabase(): Promise<IDBDatabase | null> {
  const idb = getIndexedDb()
  if (!idb) return Promise.resolve(null)

  return new Promise((resolve) => {
    try {
      const request = idb.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME)
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function runTransaction<T, TFallback = T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
  fallback: TFallback,
): Promise<T | TFallback> {
  const db = await openDatabase()
  if (!db) return fallback

  return new Promise<T | TFallback>((resolve) => {
    let result: T | TFallback = fallback
    try {
      const tx = db.transaction(STORE_NAME, mode)
      const store = tx.objectStore(STORE_NAME)
      const req = operation(store)
      req.onsuccess = () => {
        result = req.result
      }
      tx.oncomplete = () => {
        db.close()
        resolve(result)
      }
      tx.onerror = () => {
        db.close()
        resolve(fallback)
      }
      tx.onabort = () => {
        db.close()
        resolve(fallback)
      }
    } catch {
      db.close()
      resolve(fallback)
    }
  })
}

export function readVaultIdbRecord(key: string): Promise<unknown> {
  return runTransaction<unknown, null>(
    'readonly',
    (store) => store.get(key),
    null,
  )
}

export async function writeVaultIdbRecord(
  key: string,
  value: unknown,
): Promise<void> {
  await runTransaction('readwrite', (store) => store.put(value, key), undefined)
}

export async function deleteVaultIdbRecord(key: string): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(key), undefined)
}

export function isPersistedSessionExpired(
  lastActivityAt: number,
  timeoutMinutes: AutoLockMinutes,
  now = Date.now(),
): boolean {
  if (!Number.isFinite(lastActivityAt)) return true
  if (timeoutMinutes <= 0) return false
  return now - lastActivityAt >= timeoutMinutes * 60_000
}

export async function savePersistedVaultSession(
  session: PersistedVaultSession,
): Promise<void> {
  await writeVaultIdbRecord(ACTIVE_RECORD_KEY, session)
}

export async function clearPersistedVaultSession(): Promise<void> {
  await deleteVaultIdbRecord(ACTIVE_RECORD_KEY)
}

export async function loadPersistedVaultSession(
  timeoutMinutes: AutoLockMinutes,
  now = Date.now(),
): Promise<PersistedVaultSession | null> {
  const raw = await readVaultIdbRecord(ACTIVE_RECORD_KEY)

  if (
    !raw ||
    typeof raw !== 'object' ||
    !('key' in raw) ||
    !raw.key ||
    typeof raw.key !== 'object' ||
    !('lastActivityAt' in raw) ||
    typeof raw.lastActivityAt !== 'number'
  ) {
    return null
  }

  const record = raw as PersistedVaultSession
  if (isPersistedSessionExpired(record.lastActivityAt, timeoutMinutes, now)) {
    await clearPersistedVaultSession()
    return null
  }

  return {
    key: record.key,
    wrapKey:
      record.wrapKey && typeof record.wrapKey === 'object'
        ? record.wrapKey
        : null,
    wrappedKey:
      record.wrappedKey &&
      typeof record.wrappedKey === 'object' &&
      typeof record.wrappedKey.ciphertext === 'string' &&
      typeof record.wrappedKey.iv === 'string'
        ? record.wrappedKey
        : null,
    version: typeof record.version === 'string' ? record.version : null,
    accountId: typeof record.accountId === 'string' ? record.accountId : null,
    authVersion: record.authVersion === 1 ? 1 : 2,
    name: typeof record.name === 'string' ? record.name : null,
    lastActivityAt: record.lastActivityAt,
  }
}
