import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  detectBrowserLocale,
  isSupportedLocale,
} from '@/lib/i18n'
import type { Locale } from '@/lib/i18n'

const parseAcceptLanguage = (header: string): string[] =>
  header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.split(';').map((piece) => piece.trim())
      const quality = params.find((param) => param.startsWith('q='))
      return { tag, quality: quality ? Number(quality.slice(2)) : 1 }
    })
    .filter(({ tag, quality }) => tag && quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .map(({ tag }) => tag)

const readCookie = (header: string, name: string): string | undefined =>
  header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)

export const resolveRequestLocale = (
  cookieHeader = '',
  acceptLanguage = '',
): Locale => {
  const stored = readCookie(cookieHeader, LOCALE_COOKIE_NAME)
  if (isSupportedLocale(stored)) return stored
  const languages = parseAcceptLanguage(acceptLanguage)
  return languages.length > 0 ? detectBrowserLocale(languages) : DEFAULT_LOCALE
}
