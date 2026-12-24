import { translate } from '@/lib/i18n'
import type { Locale, TranslationKey } from '@/lib/i18n'

export const APP_NAME = 'Lock Room'
export const TITLE_SEPARATOR = ' | '

const ROUTE_TITLES: Partial<Record<string, TranslationKey>> = {
  '/login': 'title.login',
  '/register': 'title.register',
  '/unlock': 'title.unlock',
  '/recover': 'title.recover',
  '/upgrade': 'title.upgrade',
  '/generator': 'title.generator',
  '/dashboard': 'title.dashboard',
  '/settings/security': 'title.security',
  '/about': 'title.about',
}

export function formatPageTitle(page?: string): string {
  const clean = page?.trim()
  return clean ? `${clean}${TITLE_SEPARATOR}${APP_NAME}` : APP_NAME
}

export const getRouteTitle = (
  routeId: string | undefined,
  locale: Locale,
): string => {
  if (routeId === '/')
    return `${APP_NAME}${TITLE_SEPARATOR}${translate('title.home', undefined, locale)}`
  const key = routeId ? ROUTE_TITLES[routeId] : undefined
  return formatPageTitle(key && translate(key, undefined, locale))
}
