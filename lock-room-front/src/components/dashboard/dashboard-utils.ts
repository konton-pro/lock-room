import type { VaultListItem } from '@/services/vault'

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
export function formatDate(iso: string) {
  return Number.isFinite(Date.parse(iso))
    ? dateFormatter.format(new Date(iso))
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
