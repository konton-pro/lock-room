import { encryptVaultField } from './crypto/vault-crypto'

export const iconLabels = {
  auto: 'Automatic',
  lock: 'Lock',
  key: 'Key',
  note: 'Note',
  mail: 'Email',
  card: 'Card',
  github: 'GitHub',
  stripe: 'Stripe',
  vercel: 'Vercel',
  terminal: 'Terminal',
  figma: 'Figma',
  wifi: 'Wi-Fi',
} as const
export type VaultIcon = keyof typeof iconLabels
export type VaultHeader = {
  title: string
  icon: VaultIcon
  favorite: boolean
  tags: string[]
  /**
   * Host of a login's address, so the extension finds it without opening every
   * entry. Empty when there is none, missing when the entry predates it.
   */
  site?: string
}
export type VaultHeaderInput = {
  title: string
  icon: VaultIcon
  favorite?: boolean
  tags?: readonly string[]
  site?: string
}

const matches: Array<[RegExp, VaultIcon]> = [
  [/\bgithub\b/i, 'github'],
  [/\bstripe\b/i, 'stripe'],
  [/\bvercel\b/i, 'vercel'],
  [/\bfigma\b/i, 'figma'],
  [/\b(ssh|terminal)\b/i, 'terminal'],
  [/\bwi[ -]?fi\b/i, 'wifi'],
  [/\b(gmail|outlook|e-?mail)\b/i, 'mail'],
  [/\b(key|api|chave)\b/i, 'key'],
  [/\b(card|cartão)\b/i, 'card'],
  [/\b(notes?|notas?)\b/i, 'note'],
]
export function resolveIcon({
  title,
  icon,
}: Pick<VaultHeader, 'title' | 'icon'>): VaultIcon {
  return icon === 'auto'
    ? (matches.find(([pattern]) => pattern.test(title))?.[1] ?? 'lock')
    : icon
}

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/\s+/g, ' ')
}

export function normalizeTags(tags?: readonly unknown[]): string[] {
  if (!tags?.length) return []
  const seen = new Set<string>()
  const normalized: string[] = []
  for (const raw of tags) {
    if (typeof raw !== 'string') continue
    const clean = normalizeTag(raw)
    if (!clean) continue
    const key = clean.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    normalized.push(clean)
  }
  return normalized
}

// The optional header IV distinguishes legacy titles (including JSON-looking text).
export function parseHeader(text: string, legacy: boolean): VaultHeader {
  if (legacy) return { title: text, icon: 'auto', favorite: false, tags: [] }
  const data: unknown = JSON.parse(text)
  if (
    !data ||
    typeof data !== 'object' ||
    !('v' in data) ||
    (data.v !== 1 && data.v !== 2) ||
    !('title' in data) ||
    typeof data.title !== 'string'
  )
    throw new Error('Invalid vault header')
  const icon =
    'icon' in data &&
    typeof data.icon === 'string' &&
    Object.hasOwn(iconLabels, data.icon)
      ? (data.icon as VaultIcon)
      : 'auto'
  if (data.v === 1)
    return { title: data.title, icon, favorite: false, tags: [] }
  const favorite = 'favorite' in data && data.favorite === true
  const tags =
    'tags' in data && Array.isArray(data.tags) ? normalizeTags(data.tags) : []
  const header: VaultHeader = { title: data.title, icon, favorite, tags }
  if ('site' in data && typeof data.site === 'string') header.site = data.site
  return header
}

/** Legacy entries share one IV between header and body. */
export const headerIv = (item: { clientHeaderIv?: string; clientIv: string }) =>
  item.clientHeaderIv ?? item.clientIv

export async function encryptHeader(header: VaultHeaderInput, key: CryptoKey) {
  const { ciphertext, iv } = await encryptVaultField(
    JSON.stringify({
      v: 2,
      title: header.title,
      icon: header.icon,
      favorite: Boolean(header.favorite),
      tags: normalizeTags(header.tags),
      // Still v2: older tabs ignore it, and a missing one is filled in later.
      site: header.site,
    }),
    key,
  )
  return { encryptedHeader: ciphertext, clientHeaderIv: iv }
}
