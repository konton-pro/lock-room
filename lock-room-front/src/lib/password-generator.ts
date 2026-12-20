export type PasswordOptions = {
  length: number
  lowercase: boolean
  uppercase: boolean
  numbers: boolean
  symbols: boolean
}

export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 128

export const defaultPasswordOptions: PasswordOptions = {
  length: 20,
  lowercase: true,
  uppercase: true,
  numbers: true,
  symbols: true,
}

const CHARSETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
} as const

type CharsetName = keyof typeof CHARSETS
const CHARSET_NAMES = Object.keys(CHARSETS) as CharsetName[]

export type RandomInt = (maxExclusive: number) => number

// Rejection sampling keeps every value equally likely (no modulo bias).
export const secureRandomInt: RandomInt = (maxExclusive) => {
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 2 ** 32)
    throw new RangeError('maxExclusive must be an integer between 1 and 2^32')
  const range = 2 ** 32
  const limit = range - (range % maxExclusive)
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % maxExclusive
}

export const clampPasswordLength = (length: number): number =>
  Math.min(
    MAX_PASSWORD_LENGTH,
    Math.max(MIN_PASSWORD_LENGTH, Math.round(Number.isFinite(length) ? length : 0)),
  )

const selectedSets = (options: PasswordOptions): string[] =>
  CHARSET_NAMES.filter((name) => options[name]).map((name) => CHARSETS[name])

export const generatePassword = (
  options: PasswordOptions,
  randomInt: RandomInt = secureRandomInt,
): string => {
  const sets = selectedSets(options)
  if (sets.length === 0) throw new Error('Select at least one character type')

  const length = clampPasswordLength(options.length)
  const pool = sets.join('')
  const pick = (chars: string) => chars[randomInt(chars.length)]

  // One character of every selected type, the rest from the whole pool.
  const chars = sets.map(pick)
  while (chars.length < length) chars.push(pick(pool))

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

export type PasswordStrength = {
  bits: number
  label: 'Weak' | 'Fair' | 'Good' | 'Strong'
  level: 1 | 2 | 3 | 4
}

// Entropy of a password drawn uniformly from the selected character types.
export const estimateStrength = (options: PasswordOptions): PasswordStrength => {
  const poolSize = selectedSets(options).join('').length
  const bits = poolSize
    ? Math.floor(clampPasswordLength(options.length) * Math.log2(poolSize))
    : 0
  if (bits < 40) return { bits, label: 'Weak', level: 1 }
  if (bits < 60) return { bits, label: 'Fair', level: 2 }
  if (bits < 100) return { bits, label: 'Good', level: 3 }
  return { bits, label: 'Strong', level: 4 }
}
