import { iconLabels, normalizeTags } from './vault-header'
import type { VaultIcon } from './vault-header'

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

export type InvalidImportRow = {
  row: number
  label: string
  reason: string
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
    throw new Error('Malformed CSV: unclosed quoted field.')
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
        label: `Row ${rowNumber}`,
        reason: 'Missing entry name and URL',
      })
      return
    }

    if (!username && !password.trim() && !note) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'Missing password, username or note',
      })
      return
    }

    const body = joinNonEmptyLines([
      url ? `URL: ${url}` : null,
      username ? `Username: ${username}` : null,
      password.trim() ? `Password: ${password}` : null,
      note ? `Note: ${note}` : null,
    ])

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
        label: `Row ${rowNumber}`,
        reason: 'Missing entry name',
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
    const body =
      type === 'note' && !hasLoginFields && !fields
        ? notes
        : joinNonEmptyLines([
            uri ? `URL: ${uri}` : null,
            username ? `Username: ${username}` : null,
            password.trim() ? `Password: ${password}` : null,
            totp ? `TOTP: ${totp}` : null,
            notes ? `Notes: ${notes}` : null,
            fields ? `Fields: ${fields}` : null,
          ])

    if (!body.trim()) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'Missing secret content',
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
    throw new Error('Invalid JSON file.')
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
    throw new Error(
      'Unrecognized JSON format. Expected a Lock Room export file.',
    )
  }

  const valid: ImportCandidate[] = []
  const invalid: InvalidImportRow[] = []

  rawEntries.forEach((raw, index) => {
    const rowNumber = index + 1
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      invalid.push({
        row: rowNumber,
        label: `Entry #${rowNumber}`,
        reason: 'Entry must be an object',
      })
      return
    }

    const record = raw as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title.trim() : ''
    const body = typeof record.body === 'string' ? record.body : ''

    if (!title) {
      invalid.push({
        row: rowNumber,
        label: `Entry #${rowNumber}`,
        reason: 'Missing title',
      })
      return
    }

    if (!body.trim()) {
      invalid.push({
        row: rowNumber,
        label: title,
        reason: 'Missing content',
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
    throw new Error('The selected file is empty.')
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
    throw new Error('The selected CSV file is empty.')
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

  throw new Error(
    'Unsupported file format. Use a Lock Room JSON, Bitwarden CSV, or Chrome CSV file.',
  )
}
