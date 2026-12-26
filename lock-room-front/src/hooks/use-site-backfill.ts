import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { backfillSites } from '@/lib/vault-site-backfill'
import type { VaultHeader } from '@/lib/vault-header'
import { extensionQueries } from '@/queries/extension'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { isDecryptFailure } from './vault-card-utils'

/** Prepares older entries for the browser extension while the vault is open. */
export function useSiteBackfill(
  entries: Array<{ item: VaultListItem; header?: VaultHeader }>,
) {
  const client = useQueryClient()
  const loaded = entries.every(({ header }) => header)
  const missing = entries
    .filter(
      ({ header }) =>
        header && header.site === undefined && !isDecryptFailure(header.title),
    )
    .map(({ item }) => item.cuid)
  const { data } = useQuery({
    ...extensionQueries.status(),
    enabled:
      loaded && missing.length > 0 && vaultKeyStore.getAuthVersion() === 2,
  })
  const ids = data?.available && loaded ? missing.join() : ''
  const pending = ids !== ''

  useEffect(() => {
    if (!pending) return
    const controller = new AbortController()
    void backfillSites(client, ids.split(','), controller.signal)
    return () => controller.abort()
    // Not on ids: finished entries leave them, and the run is already going.
  }, [client, pending])
}
