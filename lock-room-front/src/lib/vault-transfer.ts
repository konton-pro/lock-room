import { serializeVaultBody, splitAddresses } from './vault-body'
import { iconLabels, normalizeTags } from './vault-header'
import type { VaultIcon } from './vault-header'
import type { TranslationKey } from '@/lib/i18n'

export type ImportFormat = 'lock-room-json' | 'bitwarden-csv' | 'chrome-csv'

export type ExportedVaultEntry = {
  title: string
  icon: VaultIcon
  favorite: boolean
  tags: string[]
  body: string
  createdAt?: string
}

export type VaultExportDocument = {
  version: 1
  source: 'lock-room'
  exportedAt: string
  entries: ExportedVaultEntry[]
}

export type ImportCandidate = {
  row: number
  title: string
  icon: VaultIcon
  favorite: boolean
  tags: string[]
  body: string
}

export type TransferReason = Extract<
  TranslationKey,
  `transfer.reason.${string}`
>

export type InvalidImportRow = {
  row: number
  label: string | null
  reason: TransferReason
}

type ImportFileErrorKey = Extract<TranslationKey, `transfer.error.${string}`>

export class ImportFileError extends Error {
  constructor(readonly key: ImportFileErrorKey) {
    super(key)
    this.name = 'ImportFileError'
  }
}

export type ParsedImportResult = {
  format: ImportFormat
  valid: ImportCandidate[]
  invalid: InvalidImportRow[]
}

export const IMPORT_FORMAT_LABELS: Record<ImportFormat, string> = {
  'lock-room-json': 'Lock Room JSON',
  'bitwarden-csv': 'Bitwarden CSV',
  'chrome-csv': 'Chrome CSV',
}

export function createExportFilename(now = new Date()): string {
  const yyyy = now.getUTCFullYear()
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(now.getUTCDate()).padStart(2, '0')
  return `lock-room-export-${yyyy}-${mm}-${dd}.json`
}

export function serializeVaultExport(
  entries: ExportedVaultEntry[],
  now = new Date(),
): string {
  const doc: VaultExportDocument = {
    version: 1,
    source: 'lock-room',
    exportedAt: now.toISOString(),
    entries,
  }
  return JSON.stringify(doc, null, 2)
}

/**
 * RFC 4180 CSV parser supporting quoted fields, escaped quotes (""),
 * embedded commas, and multiline values (CRLF or LF).
 */
export function parseCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"' && field === '') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(field)
      field = ''
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row)
      }
      row = []
    } else {
      field += ch
    }
  }

  if (inQuotes) {
    throw new ImportFileError('transfer.error.malformedCsv')
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row)
    }
  }

  return rows
}

const normalizeHeaderCell = (value: string) => value.trim().toLowerCase()

const extractHostname = (rawUrl: string): string => {
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''
  try {
    return new URL(trimmed).hostname.replace(/^www\./i, '')
  } catch {
    return trimmed
  }
}

const joinNonEmptyLines = (lines: Array<string | null | undefined>): string =>
  lines
    .filter((line): line is string => Boolean(line && line.trim()))
    .join('\n')

function parseChromeCsv(
  headers: string[],
  dataRows: string[][],
): ParsedImportResult {
  const index = (name: string) => headers.indexOf(name)
  const nameIdx = index('name')
  const urlIdx = index('url')
  const userIdx = index('username')
  const passIdx = index('password')
  const noteIdx = index('note')

  const valid: ImportCandidate[] = []
  const invalid: InvalidImportRow[] = []

  dataRows.forEach((cells, offset) => {
    const rowNumber = offset + 2
    const cell = (idx: number) => (idx >= 0 ? (cells[idx] ?? '') : '')

    const rawName = cell(nameIdx).trim()
    const url = cell(urlIdx).trim()
    const username = cell(userIdx).trim()
    const password = cell(passIdx)
    const note = cell(noteIdx).trim()

    const title = rawName || extractHostname(url)
    if (!title) {
      invalid.push({
        row: rowNumber,
        label: null,
        reason: 'transfer.reason.missingNameAndUrl',
      })
      return
    }

    if (!username && !password.trim() && !note) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'transfer.reason.missingCredentials',
      })
      return
    }

    const body = serializeVaultBody({
      type: 'login',
      username,
      password: password.trim() ? password : '',
      url,
      notes: note,
    })

    valid.push({
      row: rowNumber,
      title,
      icon: 'auto',
      favorite: false,
      tags: [],
      body,
    })
  })

  return { format: 'chrome-csv', valid, invalid }
}

function parseBitwardenCsv(
  headers: string[],
  dataRows: string[][],
): ParsedImportResult {
  const index = (name: string) => headers.indexOf(name)
  const folderIdx = index('folder')
  const collectionsIdx = index('collections')
  const favoriteIdx = index('favorite')
  const typeIdx = index('type')
  const nameIdx = index('name')
  const notesIdx = index('notes')
  const fieldsIdx = index('fields')
  const uriIdx = index('login_uri')
  const userIdx = index('login_username')
  const passIdx = index('login_password')
  const totpIdx = index('login_totp')

  const valid: ImportCandidate[] = []
  const invalid: InvalidImportRow[] = []

  dataRows.forEach((cells, offset) => {
    const rowNumber = offset + 2
    const cell = (idx: number) => (idx >= 0 ? (cells[idx] ?? '') : '')

    const title = cell(nameIdx).trim()
    if (!title) {
      invalid.push({
        row: rowNumber,
        label: null,
        reason: 'transfer.reason.missingName',
      })
      return
    }

    const type = cell(typeIdx).trim().toLowerCase()
    const favRaw = cell(favoriteIdx).trim().toLowerCase()
    const favorite = favRaw === '1' || favRaw === 'true'

    const folderTags = cell(folderIdx)
      .split('/')
      .map((part) => part.trim())
    const collectionTags = cell(collectionsIdx)
      .split(',')
      .map((part) => part.trim())
    const tags = normalizeTags([...folderTags, ...collectionTags])

    const uri = cell(uriIdx).trim()
    const username = cell(userIdx).trim()
    const password = cell(passIdx)
    const totp = cell(totpIdx).trim()
    const notes = cell(notesIdx).trim()
    const fields = cell(fieldsIdx).trim()

    const hasLoginFields = Boolean(uri || username || password.trim() || totp)
    const [url = '', ...otherUrls] = splitAddresses(uri)
    const body = hasLoginFields
      ? serializeVaultBody({
          type: 'login',
          username,
          password: password.trim() ? password : '',
          url,
          // Logins have no field of their own for these.
          notes: joinNonEmptyLines([
            notes,
            ...otherUrls.map((other) => `URL: ${other}`),
            totp ? `TOTP: ${totp}` : null,
            fields ? `Fields: ${fields}` : null,
          ]),
        })
      : type === 'note' && !fields
        ? notes
        : joinNonEmptyLines([
            notes ? `Notes: ${notes}` : null,
            fields ? `Fields: ${fields}` : null,
          ])

    if (!body.trim()) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'transfer.reason.missingSecret',
      })
      return
    }

    const icon: VaultIcon =
      type === 'note' ? 'note' : type === 'card' ? 'card' : 'auto'

    valid.push({
      row: rowNumber,
      title,
      icon,
      favorite,
      tags,
      body,
    })
  })

  return { format: 'bitwarden-csv', valid, invalid }
}

function parseLockRoomJson(text: string): ParsedImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ImportFileError('transfer.error.invalidJson')
  }

  let rawEntries: unknown[]
  if (Array.isArray(parsed)) {
    rawEntries = parsed
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'entries' in parsed &&
    Array.isArray(parsed.entries)
  ) {
    rawEntries = parsed.entries
  } else {
    throw new ImportFileError('transfer.error.unrecognizedJson')
  }

  const valid: ImportCandidate[] = []
  const invalid: InvalidImportRow[] = []

  rawEntries.forEach((raw, index) => {
    const rowNumber = index + 1
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      invalid.push({
        row: rowNumber,
        label: null,
        reason: 'transfer.reason.notAnObject',
      })
      return
    }

    const record = raw as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title.trim() : ''
    const body = typeof record.body === 'string' ? record.body : ''

    if (!title) {
      invalid.push({
        row: rowNumber,
        label: null,
        reason: 'transfer.reason.missingTitle',
      })
      return
    }

    if (!body.trim()) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'transfer.reason.missingContent',
      })
      return
    }

    const icon =
      typeof record.icon === 'string' && Object.hasOwn(iconLabels, record.icon)
        ? (record.icon as VaultIcon)
        : 'auto'
    const favorite = record.favorite === true
    const tags = Array.isArray(record.tags) ? normalizeTags(record.tags) : []

    valid.push({
      row: rowNumber,
      title,
      icon,
      favorite,
      tags,
      body,
    })
  })

  return { format: 'lock-room-json', valid, invalid }
}

export function parseImportFile(
  content: string,
  filename = '',
): ParsedImportResult {
  const cleaned = content.replace(/^\uFEFF/, '')
  const trimmed = cleaned.trim()
  if (!trimmed) {
    throw new ImportFileError('transfer.error.emptyFile')
  }

  const looksLikeJson =
    filename.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[')

  if (looksLikeJson) {
    return parseLockRoomJson(trimmed)
  }

  const rows = parseCsvRows(cleaned)
  if (rows.length === 0) {
    throw new ImportFileError('transfer.error.emptyCsv')
  }

  const headers = rows[0].map(normalizeHeaderCell)
  const dataRows = rows.slice(1)

  const isBitwarden =
    headers.includes('name') &&
    headers.includes('type') &&
    (headers.includes('login_password') ||
      headers.includes('login_username') ||
      headers.includes('notes'))
  if (isBitwarden) {
    return parseBitwardenCsv(headers, dataRows)
  }

  const isChrome =
    headers.includes('url') &&
    headers.includes('username') &&
    headers.includes('password')
  if (isChrome) {
    return parseChromeCsv(headers, dataRows)
  }

  throw new ImportFileError('transfer.error.unsupportedFormat')
}
