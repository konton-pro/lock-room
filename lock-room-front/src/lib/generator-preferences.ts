import {
  clampPasswordLength,
  defaultPasswordOptions,
} from './password-generator'
import type { PasswordOptions } from './password-generator'

const STORAGE_KEY = 'lock-room:generator'
const TYPES = ['lowercase', 'uppercase', 'numbers', 'symbols'] as const

// Only the generator settings are stored. Generated passwords never are.
export const parsePasswordOptions = (raw: string | null): PasswordOptions => {
  try {
    const data: unknown = JSON.parse(raw ?? 'null')
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return defaultPasswordOptions
    const stored = data as Record<string, unknown>
    const options = {
      ...defaultPasswordOptions,
      length:
        typeof stored.length === 'number' && Number.isFinite(stored.length)
          ? clampPasswordLength(stored.length)
          : defaultPasswordOptions.length,
    }
    for (const type of TYPES)
      if (typeof stored[type] === 'boolean') options[type] = stored[type]
    return TYPES.some((type) => options[type])
      ? options
      : defaultPasswordOptions
  } catch {
    return defaultPasswordOptions
  }
}

export const loadPasswordOptions = (): PasswordOptions => {
  if (typeof window === 'undefined') return defaultPasswordOptions
  try {
    return parsePasswordOptions(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return defaultPasswordOptions
  }
}

export const savePasswordOptions = (options: PasswordOptions): void => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(options))
  } catch {
    // Private mode or a full quota: the generator still works without saving.
  }
}
