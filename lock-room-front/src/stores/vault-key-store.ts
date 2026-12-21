import { importRawKey } from '@/lib/crypto/keys'

const VERSION_STORAGE = 'lock-room:vault-version'

type VaultSession = {
  key: CryptoKey | null
  version: string | null
  accountId: string | null
  authVersion: 1 | 2
}

const empty: VaultSession = {
  key: null,
  version: null,
  accountId: null,
  authVersion: 2,
}

let current: VaultSession = { ...empty }

export const vaultKeyStore = {
  getKey: (): CryptoKey | null => current.key,
  requireKey: (): CryptoKey => {
    if (!current.key) throw new Error('Vault is locked')
    return current.key
  },
  getVersion: (): string | null => current.version,
  getAccountId: (): string | null => current.accountId,
  getAuthVersion: (): 1 | 2 => current.authVersion,
  unlock: async (
    vaultKeyHex: string,
    session: Omit<VaultSession, 'key'>,
  ): Promise<void> => {
    const key = await importRawKey(vaultKeyHex)
    current = { ...session, key }
  },
  setVersion: (version: string | null): void => {
    current = { ...current, version }
  },
  markUpgraded: (accountId: string): void => {
    current = { ...current, accountId, authVersion: 2 }
  },
  notifyRotation: (version: string): void => {
    try {
      localStorage.setItem(VERSION_STORAGE, version)
    } catch {
      return
    }
  },
  clearKey: (): void => {
    current = { ...empty }
  },
}
