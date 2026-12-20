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
export type VaultHeader = { title: string; icon: VaultIcon }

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
export function resolveIcon({ title, icon }: VaultHeader): VaultIcon {
  return icon === 'auto'
    ? (matches.find(([pattern]) => pattern.test(title))?.[1] ?? 'lock')
    : icon
}

// The optional header IV distinguishes legacy titles (including JSON-looking text).
export function parseHeader(text: string, legacy: boolean): VaultHeader {
  if (legacy) return { title: text, icon: 'auto' }
  const data: unknown = JSON.parse(text)
  if (
    !data ||
    typeof data !== 'object' ||
    !('v' in data) ||
    data.v !== 1 ||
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
  return { title: data.title, icon }
}

export async function encryptHeader(
  { title, icon }: VaultHeader,
  key: CryptoKey,
) {
  const { ciphertext, iv } = await encryptVaultField(
    JSON.stringify({ v: 1, title, icon }),
    key,
  )
  return { encryptedHeader: ciphertext, clientHeaderIv: iv }
}
