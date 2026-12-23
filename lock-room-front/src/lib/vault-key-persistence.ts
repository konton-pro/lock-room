import type { AutoLockMinutes } from './auto-lock'

const DB_NAME = 'lock-room-vault'
const DB_VERSION = 1
const STORE_NAME = 'session'
const RECORD_KEY = 'active'

export type PersistedVaultSession = {
  key: CryptoKey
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
  await runTransaction(
    'readwrite',
    (store) => store.put(session, RECORD_KEY),
    undefined,
  )
}

export async function clearPersistedVaultSession(): Promise<void> {
  await runTransaction(
    'readwrite',
    (store) => store.delete(RECORD_KEY),
    undefined,
  )
}

export async function loadPersistedVaultSession(
  timeoutMinutes: AutoLockMinutes,
  now = Date.now(),
): Promise<PersistedVaultSession | null> {
  const raw = await runTransaction<unknown>(
    'readonly',
    (store) => store.get(RECORD_KEY),
    null,
  )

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
    version: typeof record.version === 'string' ? record.version : null,
    accountId: typeof record.accountId === 'string' ? record.accountId : null,
    authVersion: record.authVersion === 1 ? 1 : 2,
    name: typeof record.name === 'string' ? record.name : null,
    lastActivityAt: record.lastActivityAt,
  }
}
