import type { VaultIcon } from './vault-header'

export const VAULT_BODY_MARKER = 'entry' as const
export const VAULT_BODY_VERSION = 1 as const

export const ENTRY_TYPES = ['login', 'note', 'card', 'api_key'] as const
export type EntryType = (typeof ENTRY_TYPES)[number]

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  login: 'Login',
  note: 'Note',
  card: 'Card',
  api_key: 'API Key',
}

export const ENTRY_TYPE_DEFAULT_ICON: Record<EntryType, VaultIcon> = {
  login: 'auto',
  note: 'note',
  card: 'card',
  api_key: 'key',
}

export type LoginEntryBody = {
  type: 'login'
  username: string
  password: string
  url: string
  notes: string
}

export type NoteEntryBody = {
  type: 'note'
  content: string
  url: string
}

export type CardEntryBody = {
  type: 'card'
  cardholder: string
  number: string
  expiry: string
  cvv: string
  url: string
  notes: string
}

export type ApiKeyEntryBody = {
  type: 'api_key'
  key: string
  prefix: string
  endpoint: string
  notes: string
}

export type VaultEntryBody =
  | LoginEntryBody
  | NoteEntryBody
  | CardEntryBody
  | ApiKeyEntryBody

export type ParsedVaultBody = {
  entry: VaultEntryBody
  legacy: boolean
}

export function isEntryType(value: unknown): value is EntryType {
  return (
    typeof value === 'string' &&
    (ENTRY_TYPES as readonly string[]).includes(value)
  )
}

export function createEmptyEntryBody(type: EntryType): VaultEntryBody {
  switch (type) {
    case 'login':
      return { type: 'login', username: '', password: '', url: '', notes: '' }
    case 'note':
      return { type: 'note', content: '', url: '' }
    case 'card':
      return {
        type: 'card',
        cardholder: '',
        number: '',
        expiry: '',
        cvv: '',
        url: '',
        notes: '',
      }
    case 'api_key':
      return { type: 'api_key', key: '', prefix: '', endpoint: '', notes: '' }
  }
}

const asString = (record: Record<string, unknown>, key: string): string =>
  typeof record[key] === 'string' ? record[key] : ''

/**
 * Parses a decrypted vault body string into a typed structure.
 * Legacy plaintext entries (including arbitrary JSON written by the user)
 * are treated losslessly as a secure `note` without requiring server migration.
 */
export function parseVaultBody(raw: string): ParsedVaultBody {
  if (raw.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as Record<string, unknown>
        if (
          record.$lockRoom === VAULT_BODY_MARKER &&
          record.v === VAULT_BODY_VERSION &&
          isEntryType(record.type)
        ) {
          switch (record.type) {
            case 'login':
              return {
                legacy: false,
                entry: {
                  type: 'login',
                  username: asString(record, 'username'),
                  password: asString(record, 'password'),
                  url: asString(record, 'url'),
                  notes: asString(record, 'notes'),
                },
              }
            case 'note':
              return {
                legacy: false,
                entry: {
                  type: 'note',
                  content: asString(record, 'content'),
                  url: asString(record, 'url'),
                },
              }
            case 'card':
              return {
                legacy: false,
                entry: {
                  type: 'card',
                  cardholder: asString(record, 'cardholder'),
                  number: asString(record, 'number'),
                  expiry: asString(record, 'expiry'),
                  cvv: asString(record, 'cvv'),
                  url: asString(record, 'url'),
                  notes: asString(record, 'notes'),
                },
              }
            case 'api_key':
              return {
                legacy: false,
                entry: {
                  type: 'api_key',
                  key: asString(record, 'key'),
                  prefix: asString(record, 'prefix'),
                  endpoint: asString(record, 'endpoint'),
                  notes: asString(record, 'notes'),
                },
              }
          }
        }
      }
    } catch {
      // Plain text starting with `{` falls through to legacy note handling.
    }
  }

  return {
    legacy: true,
    entry: { type: 'note', content: raw, url: '' },
  }
}

export function serializeVaultBody(entry: VaultEntryBody): string {
  return JSON.stringify({
    $lockRoom: VAULT_BODY_MARKER,
    v: VAULT_BODY_VERSION,
    ...entry,
  })
}

export function hasEntryBodyContent(entry: VaultEntryBody): boolean {
  switch (entry.type) {
    case 'login':
      return Boolean(
        entry.password.trim() ||
        entry.username.trim() ||
        entry.url.trim() ||
        entry.notes.trim(),
      )
    case 'note':
      return Boolean(entry.content.trim() || entry.url.trim())
    case 'card':
      return Boolean(
        entry.number.trim() ||
        entry.cardholder.trim() ||
        entry.expiry.trim() ||
        entry.cvv.trim() ||
        entry.url.trim() ||
        entry.notes.trim(),
      )
    case 'api_key':
      return Boolean(
        entry.key.trim() ||
        entry.prefix.trim() ||
        entry.endpoint.trim() ||
        entry.notes.trim(),
      )
  }
}

const joinNonEmpty = (lines: Array<string | false | null | undefined>) =>
  lines.filter((line): line is string => Boolean(line)).join('\n')

/**
 * Preserves user-entered values when switching between entry types in the form.
 */
export function convertEntryBodyType(
  current: VaultEntryBody,
  nextType: EntryType,
): VaultEntryBody {
  if (current.type === nextType) return current

  if (nextType === 'note') {
    if (current.type === 'login') {
      return {
        type: 'note',
        url: current.url,
        content: joinNonEmpty([
          current.username.trim() && `Username: ${current.username.trim()}`,
          current.password && `Password: ${current.password}`,
          current.notes.trim(),
        ]),
      }
    }
    if (current.type === 'card') {
      return {
        type: 'note',
        url: current.url,
        content: joinNonEmpty([
          current.cardholder.trim() &&
            `Cardholder: ${current.cardholder.trim()}`,
          current.number.trim() && `Number: ${current.number.trim()}`,
          current.expiry.trim() && `Expiry: ${current.expiry.trim()}`,
          current.cvv.trim() && `CVV: ${current.cvv.trim()}`,
          current.notes.trim(),
        ]),
      }
    }
    if (current.type === 'api_key') {
      return {
        type: 'note',
        url: current.endpoint,
        content: joinNonEmpty([
          current.prefix.trim() && `Key ID: ${current.prefix.trim()}`,
          current.key && `API Key: ${current.key}`,
          current.notes.trim(),
        ]),
      }
    }
    return current
  }

  if (nextType === 'login') {
    if (current.type === 'api_key') {
      return {
        type: 'login',
        username: current.prefix,
        password: current.key,
        url: current.endpoint,
        notes: current.notes,
      }
    }
    if (current.type === 'note') {
      const singleLineSecret =
        current.content.trim().length > 0 &&
        !current.content.includes('\n') &&
        !/\s/.test(current.content.trim())
      return {
        type: 'login',
        username: '',
        password: singleLineSecret ? current.content.trim() : '',
        url: current.url,
        notes: singleLineSecret ? '' : current.content,
      }
    }
    if (current.type === 'card') {
      return {
        type: 'login',
        username: current.cardholder,
        password: '',
        url: current.url,
        notes: current.notes,
      }
    }
    return current
  }

  if (nextType === 'api_key') {
    if (current.type === 'login') {
      return {
        type: 'api_key',
        key: current.password,
        prefix: current.username,
        endpoint: current.url,
        notes: current.notes,
      }
    }
    if (current.type === 'note') {
      const singleLineSecret =
        current.content.trim().length > 0 &&
        !current.content.includes('\n') &&
        !/\s/.test(current.content.trim())
      return {
        type: 'api_key',
        key: singleLineSecret ? current.content.trim() : '',
        prefix: '',
        endpoint: current.url,
        notes: singleLineSecret ? '' : current.content,
      }
    }
    if (current.type === 'card') {
      return {
        type: 'api_key',
        key: '',
        prefix: '',
        endpoint: current.url,
        notes: current.notes,
      }
    }
    return current
  }

  // nextType === 'card'
  return {
    type: 'card',
    cardholder: current.type === 'login' ? current.username : '',
    number: '',
    expiry: '',
    cvv: '',
    url: current.type === 'api_key' ? current.endpoint : current.url,
    notes: current.type === 'note' ? current.content : current.notes,
  }
}

export function formatCardNumberDisplay(raw: string): string {
  const compact = raw.replace(/\s+/g, '')
  if (/^\d{12,19}$/.test(compact)) {
    return compact.replace(/(.{4})(?=.)/g, '$1 ')
  }
  return raw
}

/**
 * Primary secret value copied when the user clicks the quick Copy button.
 */
export function getVaultBodyCopyValue(raw: string): string {
  const { entry } = parseVaultBody(raw)
  switch (entry.type) {
    case 'login':
      return entry.password || entry.username || entry.url || entry.notes
    case 'note':
      return entry.content || entry.url
    case 'card':
      return (
        entry.number ||
        entry.cardholder ||
        entry.cvv ||
        entry.url ||
        entry.notes
      )
    case 'api_key':
      return entry.key || entry.prefix || entry.endpoint || entry.notes
  }
}

/**
 * Concise single-line preview displayed on a revealed VaultCard.
 */
export function getVaultBodyPreview(raw: string): string {
  const { entry } = parseVaultBody(raw)
  switch (entry.type) {
    case 'login':
      return entry.password || entry.username || entry.url || entry.notes
    case 'note':
      return entry.content || entry.url
    case 'card':
      return entry.number
        ? formatCardNumberDisplay(entry.number)
        : entry.cardholder || entry.url || entry.notes
    case 'api_key':
      return entry.key || entry.prefix || entry.endpoint || entry.notes
  }
}

export function getSafeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)
        ? `https://${trimmed}`
        : null
    if (!candidate) return null
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.href
  } catch {
    return null
  }
}

/** Host of a web address, as browsers write it, or '' if it is not one. */
function getWebHost(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  const address = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : // No scheme: a host, IPv6 included, then an optional port and path.
      /^(\[[0-9a-f:.]+\]|[^\s:/?#@[\]\\]+)(:\d+)?([/?#].*)?$/i.test(trimmed)
      ? `https://${trimmed}`
      : null
  if (!address) return ''
  try {
    return new URL(address).hostname
  } catch {
    return ''
  }
}

/** Password managers may export several addresses separated by commas. */
export function splitAddresses(raw: string): string[] {
  const all = raw
    .split(/,(?=[a-z][a-z0-9+.-]*:\/\/)/i)
    .map((address) => address.trim())
    .filter(Boolean)
  const web = all.find((address) => /^https?:\/\//i.test(address))
  return web ? [web, ...all.filter((address) => address !== web)] : all
}

/**
 * Reads the text that CSV imports used to save for a login, as a note:
 * "URL: …", then "Username: …" and "Password: …", each on its own line and in
 * this order, then the rest. Returns null for any other text.
 */
export function parseImportedLogin(text: string): LoginEntryBody | null {
  const match =
    /^URL: (.+)(?:\nUsername: (.+))?(?:\nPassword: (.+))?(?:\n((?:TOTP|Notes?|Fields): [^]*))?$/.exec(
      text,
    )
  if (!match) return null
  const [, url, username = '', password = '', rest = ''] = match
  if (!username && !password) return null
  return {
    type: 'login',
    username,
    password,
    url: splitAddresses(url)[0] ?? '',
    notes: rest,
  }
}

/** The host kept in the encrypted header. Only logins can be filled in. */
export function getLoginSite(raw: string): string {
  const { entry } = parseVaultBody(raw)
  const login =
    entry.type === 'note' ? parseImportedLogin(entry.content) : entry
  return login?.type === 'login' ? getWebHost(login.url) : ''
}

export function isDefaultIconForAnyType(icon: VaultIcon): boolean {
  return icon === 'auto' || icon === 'note' || icon === 'card' || icon === 'key'
}
