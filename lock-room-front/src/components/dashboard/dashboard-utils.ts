import { getLocale } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n'
import type { VaultListItem } from '@/services/vault'

const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }),
  'pt-BR': new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }),
}

export function formatDate(iso: string, locale: Locale = getLocale()) {
  return Number.isFinite(Date.parse(iso))
    ? dateFormatters[locale].format(new Date(iso))
    : 'N/A'
}
export function getLatestCreatedAt(items: VaultListItem[]) {
  return items.reduce<string | null>(
    (latest, item) =>
      !latest || Date.parse(item.createdAt) > Date.parse(latest)
        ? item.createdAt
        : latest,
    null,
  )
}
export const formatId = (cuid: string) => 'VT-' + cuid.slice(-4).toUpperCase()
export const normalizeSearchText = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
