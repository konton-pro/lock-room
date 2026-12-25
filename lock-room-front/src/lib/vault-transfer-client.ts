import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import { getLoginSite } from './vault-body'
import { encryptHeader, parseHeader } from './vault-header'
import { createExportFilename, serializeVaultExport } from './vault-transfer'
import type {
  ExportedVaultEntry,
  ImportCandidate,
  InvalidImportRow,
  TransferReason,
} from './vault-transfer'
import { createVaultItem, getVaultItem, listVaultItems } from '@/services/vault'

export const TRANSFER_BATCH_SIZE = 5

export type ExportProgress = {
  done: number
  total: number
}

type FailedExport = { cuid: string; reason: TransferReason }

export type ExportVaultResult = {
  entries: ExportedVaultEntry[]
  failed: FailedExport[]
  json: string
  filename: string
}

export async function exportVaultEntries(
  key: CryptoKey,
  onProgress: (progress: ExportProgress) => void = () => undefined,
  batchSize = TRANSFER_BATCH_SIZE,
): Promise<ExportVaultResult> {
  const items = await listVaultItems()
  const entries: ExportedVaultEntry[] = []
  const failed: FailedExport[] = []
  const total = items.length
  let done = 0

  onProgress({ done: 0, total })

  for (let start = 0; start < total; start += batchSize) {
    const batch = items.slice(start, start + batchSize)
    const results = await Promise.all(
      batch.map(async (item) => {
        try {
          const full = await getVaultItem(item.cuid)
          const [rawHeader, body] = await Promise.all([
            decryptVaultField(
              full.encryptedHeader,
              full.clientHeaderIv ?? full.clientIv,
              key,
            ),
            decryptVaultField(full.encryptedBody, full.clientIv, key),
          ])
          const header = parseHeader(rawHeader, !full.clientHeaderIv)
          return {
            ok: true as const,
            entry: {
              title: header.title,
              icon: header.icon,
              favorite: header.favorite,
              tags: header.tags,
              body,
              createdAt: full.createdAt,
            },
          }
        } catch {
          return {
            ok: false as const,
            cuid: item.cuid,
            reason: 'transfer.reason.decryptFailed' as const,
          }
        }
      }),
    )

    for (const result of results) {
      if (result.ok) entries.push(result.entry)
      else failed.push({ cuid: result.cuid, reason: result.reason })
      done += 1
    }
    onProgress({ done, total })
  }

  return {
    entries,
    failed,
    json: serializeVaultExport(entries),
    filename: createExportFilename(),
  }
}

export type ImportProgress = {
  done: number
  total: number
  created: number
  failed: number
}

export type ImportVaultResult = {
  created: number
  failed: InvalidImportRow[]
}

export async function importVaultEntries(
  candidates: ImportCandidate[],
  key: CryptoKey,
  onProgress: (progress: ImportProgress) => void = () => undefined,
  batchSize = TRANSFER_BATCH_SIZE,
): Promise<ImportVaultResult> {
  const total = candidates.length
  let done = 0
  let created = 0
  const failed: InvalidImportRow[] = []

  onProgress({ done: 0, total, created: 0, failed: 0 })

  for (let start = 0; start < total; start += batchSize) {
    const batch = candidates.slice(start, start + batchSize)
    const results = await Promise.all(
      batch.map(async (candidate) => {
        try {
          const [header, content] = await Promise.all([
            encryptHeader(
              {
                title: candidate.title,
                icon: candidate.icon,
                favorite: candidate.favorite,
                tags: candidate.tags,
                site: getLoginSite(candidate.body),
              },
              key,
            ),
            encryptVaultField(candidate.body, key),
          ])
          await createVaultItem({
            ...header,
            encryptedBody: content.ciphertext,
            clientIv: content.iv,
          })
          return { ok: true as const }
        } catch {
          return {
            ok: false as const,
            row: {
              row: candidate.row,
              label: candidate.title,
              reason: 'transfer.reason.saveFailed' as const,
            },
          }
        }
      }),
    )

    for (const result of results) {
      if (result.ok) created += 1
      else failed.push(result.row)
      done += 1
    }
    onProgress({ done, total, created, failed: failed.length })
  }

  return { created, failed }
}
