import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import { parseHeader } from '@/lib/vault-header'

export type CheckableEntry = {
  encryptedHeader: string
  clientIv: string
  clientHeaderIv?: string | null
}

const opensHeader = async (entry: CheckableEntry, key: CryptoKey) => {
  const legacy = !entry.clientHeaderIv
  const text = await decryptVaultField(
    entry.encryptedHeader,
    entry.clientHeaderIv ?? entry.clientIv,
    key,
  ).catch(() => null)
  if (text === null) return false
  return Promise.resolve()
    .then(() => parseHeader(text, legacy))
    .then(
      () => true,
      () => false,
    )
}

export const checkVaultHeaders = async (
  entries: CheckableEntry[],
  key: CryptoKey,
  onProgress: (done: number, total: number) => void = () => undefined,
  batchSize = 25,
): Promise<number | null> => {
  onProgress(0, entries.length)
  for (let start = 0; start < entries.length; start += batchSize) {
    const batch = entries.slice(start, start + batchSize)
    const results = await Promise.all(
      batch.map((entry) => opensHeader(entry, key)),
    )
    if (results.includes(false)) return null
    onProgress(start + batch.length, entries.length)
  }
  return entries.length
}
