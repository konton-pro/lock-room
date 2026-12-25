import type { QueryClient } from '@tanstack/react-query'
import { HTTPError } from 'ky'
import { getVaultItem, updateVaultHeader } from '@/services/vault'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { decryptVaultField } from './crypto/vault-crypto'
import { getLoginSite } from './vault-body'
import { inOneTab, updateInBackground } from './vault-locks'
import { encryptHeader, parseHeader } from './vault-header'
import type { VaultHeader } from './vault-header'

// Two requests an entry, which leaves most of the API's limit to the user.
export const BACKFILL_DELAY_MS = 3000

const headerIv = (item: Pick<VaultListItem, 'clientHeaderIv' | 'clientIv'>) =>
  item.clientHeaderIv ?? item.clientIv

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
  })

async function addSite(client: QueryClient, id: string, signal: AbortSignal) {
  const key = vaultKeyStore.getKey()
  if (!key) return
  // No retries: a password change may be waiting for this to end.
  const item = await getVaultItem(id, { retry: 0 })
  const iv = headerIv(item)
  const opened = await Promise.all([
    decryptVaultField(item.encryptedHeader, iv, key),
    decryptVaultField(item.encryptedBody, item.clientIv, key),
  ])
    .then(([text, body]) => ({
      header: parseHeader(text, !item.clientHeaderIv),
      body,
    }))
    .catch(() => null)
  if (!opened || opened.header.site !== undefined) return

  const header: VaultHeader = {
    ...opened.header,
    site: getLoginSite(opened.body),
  }
  const payload = await encryptHeader(header, key)
  if (signal.aborted) return
  // An edit made meanwhile, here or elsewhere, wins over this one.
  await updateVaultHeader(id, { ...payload, expectedHeaderIv: iv })
  // Locked meanwhile, which cleared the cache. Do not fill it again.
  if (vaultKeyStore.getKey() !== key) return
  client.setQueryData(['vault', 'title', id, payload.clientHeaderIv], header)
  client.setQueryData<VaultListItem[]>(['vault', 'list'], (items) =>
    items?.map((current) =>
      current.cuid === id && headerIv(current) === iv
        ? { ...current, ...payload }
        : current,
    ),
  )
}

async function addSites(
  client: QueryClient,
  ids: readonly string[],
  signal: AbortSignal,
) {
  for (const id of ids) {
    let done = false
    while (!done) {
      await wait(BACKFILL_DELAY_MS, signal)
      if (signal.aborted || !vaultKeyStore.getKey()) return
      try {
        done = await updateInBackground(() => addSite(client, id, signal))
      } catch (cause) {
        done =
          cause instanceof HTTPError &&
          [404, 409].includes(cause.response.status)
        // Offline or rate limited: the next visit carries on from here.
        if (!done) return
      }
    }
  }
}

/**
 * Adds the site to entries saved before headers had one, one at a time and in
 * one tab at a time. Waits while a password change is open in any tab.
 */
export async function backfillSites(
  client: QueryClient,
  ids: readonly string[],
  signal: AbortSignal,
) {
  try {
    await inOneTab(() => addSites(client, ids, signal), signal)
  } catch (cause) {
    if (!signal.aborted) throw cause
  }
}
