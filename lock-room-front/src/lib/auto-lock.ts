import { translate } from './i18n'
import type { Locale } from './i18n'

export const AUTO_LOCK_STORAGE_KEY = 'lock-room:auto-lock-minutes'
export const AUTO_LOCK_OPTIONS = [1, 5, 15, 30, 60, 0] as const
export type AutoLockMinutes = (typeof AUTO_LOCK_OPTIONS)[number]

export const DEFAULT_AUTO_LOCK_MINUTES: AutoLockMinutes = 15
export const AUTO_LOCK_WARNING_MAX_MS = 60_000

const validOptions = new Set<number>(AUTO_LOCK_OPTIONS)
let listeners: Array<() => void> = []
let memoryMinutes: AutoLockMinutes | null = null

const notify = () => listeners.forEach((fn) => fn())

export const isAutoLockMinutes = (value: number): value is AutoLockMinutes =>
  validOptions.has(value)

export const getWarningLeadMs = (timeoutMs: number): number =>
  Math.min(AUTO_LOCK_WARNING_MAX_MS, Math.floor(timeoutMs / 2))

export function loadAutoLockMinutes(): AutoLockMinutes {
  try {
    const raw = window.localStorage.getItem(AUTO_LOCK_STORAGE_KEY)
    if (raw !== null) {
      const parsed = Number(raw)
      if (isAutoLockMinutes(parsed)) return parsed
    }
  } catch {
    // Fall back to in-memory preference when localStorage is unavailable.
  }
  return memoryMinutes ?? DEFAULT_AUTO_LOCK_MINUTES
}

export function saveAutoLockMinutes(minutes: AutoLockMinutes): void {
  memoryMinutes = minutes
  try {
    window.localStorage.setItem(AUTO_LOCK_STORAGE_KEY, String(minutes))
  } catch {
    // Ignore storage errors (private browsing / restricted storage).
  }
  notify()
}

export function resetAutoLockMinutes(): void {
  memoryMinutes = null
  try {
    window.localStorage.removeItem(AUTO_LOCK_STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
  notify()
}

export function subscribeAutoLockMinutes(listener: () => void): () => void {
  listeners = [...listeners, listener]
  return () => {
    listeners = listeners.filter((fn) => fn !== listener)
  }
}

export function formatAutoLockOption(
  minutes: AutoLockMinutes,
  locale?: Locale,
): string {
  if (minutes === 0)
    return translate('autoLock.option.never', undefined, locale)
  if (minutes === 1)
    return translate('autoLock.option.oneMinute', undefined, locale)
  if (minutes === DEFAULT_AUTO_LOCK_MINUTES)
    return translate('autoLock.option.default', undefined, locale)
  return translate('autoLock.option.minutes', { minutes }, locale)
}
