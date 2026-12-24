import { createContext, useContext, useSyncExternalStore } from 'react'
import { en } from './en'
import { ptBR } from './pt-BR'
import type { TranslationKey } from './en'

export type { TranslationKey }
export type Locale = 'en' | 'pt-BR'

export type PluralKey = TranslationKey extends infer Key
  ? Key extends `${infer Base}.one`
    ? Base
    : never
  : never

export const LOCALE_STORAGE_KEY = 'lock-room:locale'
export const LOCALE_COOKIE_NAME = 'lock-room-locale'
const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365
export const DEFAULT_LOCALE: Locale = 'en'

export const InitialLocaleContext = createContext<Locale>(DEFAULT_LOCALE)

const dictionaries: Record<Locale, Record<TranslationKey, string>> = {
  en,
  'pt-BR': ptBR,
}

let listeners: Array<() => void> = []
let currentLocale: Locale | null = null

const notify = () => listeners.forEach((listener) => listener())

export function isSupportedLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'pt-BR'
}

export function detectBrowserLocale(
  languages?: readonly string[],
  fallbackLanguage?: string,
): Locale {
  const candidates: string[] = []
  if (languages && languages.length > 0) {
    candidates.push(...languages)
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      candidates.push(...navigator.languages)
    }
    if (navigator.language) {
      candidates.push(navigator.language)
    }
  }
  if (fallbackLanguage) candidates.push(fallbackLanguage)

  for (const raw of candidates) {
    const normalized = raw.trim().toLowerCase()
    if (normalized === 'pt' || normalized.startsWith('pt-')) return 'pt-BR'
    if (normalized === 'en' || normalized.startsWith('en-')) return 'en'
  }
  return DEFAULT_LOCALE
}

function readStoredLocale(): Locale | null {
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    return isSupportedLocale(raw) ? raw : null
  } catch {
    return null
  }
}

export function getLocale(): Locale {
  if (currentLocale !== null) return currentLocale
  if (typeof window === 'undefined') return DEFAULT_LOCALE
  currentLocale = readStoredLocale() ?? detectBrowserLocale()
  return currentLocale
}

const writeLocaleCookie = (value: string, maxAge: number) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${LOCALE_COOKIE_NAME}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`
}

export const syncLocaleCookie = (): void => {
  const stored = readStoredLocale()
  if (stored) writeLocaleCookie(stored, LOCALE_COOKIE_MAX_AGE_SECONDS)
}

export function setLocale(next: Locale): void {
  if (!isSupportedLocale(next)) return
  currentLocale = next
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
  } catch {
    // Ignore storage errors (private browsing / restricted storage).
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next
    writeLocaleCookie(next, LOCALE_COOKIE_MAX_AGE_SECONDS)
  }
  notify()
}

export function resetLocale(): void {
  currentLocale = null
  try {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
  if (typeof document !== 'undefined') writeLocaleCookie('', 0)
  notify()
}

export function subscribeLocale(listener: () => void): () => void {
  listeners = [...listeners, listener]
  return () => {
    listeners = listeners.filter((fn) => fn !== listener)
  }
}

export function translate(
  key: TranslationKey,
  params?: Record<string, string | number>,
  locale: Locale = getLocale(),
): string {
  const template = dictionaries[locale][key]
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    token in params ? String(params[token]) : `{${token}}`,
  )
}

export const translatePlural = (
  key: PluralKey,
  count: number,
  params?: Record<string, string | number>,
  locale: Locale = getLocale(),
): string =>
  translate(
    `${key}.${count === 1 ? 'one' : 'other'}`,
    { count, ...params },
    locale,
  )

export function useLocale(): Locale {
  const initialLocale = useContext(InitialLocaleContext)
  return useSyncExternalStore(subscribeLocale, getLocale, () => initialLocale)
}

export function useI18n() {
  const locale = useLocale()
  const t = (key: TranslationKey, params?: Record<string, string | number>) =>
    translate(key, params, locale)
  const tPlural = (
    key: PluralKey,
    count: number,
    params?: Record<string, string | number>,
  ) => translatePlural(key, count, params, locale)
  return { locale, setLocale, t, tPlural }
}
