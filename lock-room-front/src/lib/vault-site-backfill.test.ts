import { QueryClient } from '@tanstack/react-query'
import { HTTPError } from 'ky'
import type { NormalizedOptions } from 'ky'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getVaultItem, updateVaultHeader } from '@/services/vault'
import type { VaultItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { generateRandomKey, importRawKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import { serializeVaultBody } from './vault-body'
import { encryptHeader, parseHeader } from './vault-header'
import { inOneTab, updateInBackground } from './vault-locks'
import { BACKFILL_DELAY_MS, backfillSites } from './vault-site-backfill'

vi.mock('@/services/vault', () => ({
  getVaultItem: vi.fn(),
  updateVaultHeader: vi.fn(),
}))
vi.mock('./vault-locks', () => ({
  inOneTab: vi.fn(),
  updateInBackground: vi.fn(),
}))
const getItem = vi.mocked(getVaultItem)
const updateHeader = vi.mocked(updateVaultHeader)

const httpError = (status: number) =>
  new HTTPError(
    new Response(null, { status }),
    new Request('http://localhost'),
    {} as NormalizedOptions,
  )

describe('backfillSites', () => {
  let key: CryptoKey
  let client: QueryClient
  let items: VaultItem[]

  const login = (url: string) =>
    serializeVaultBody({
      type: 'login',
      username: 'david',
      password: 'secret',
      url,
      notes: '',
    })
  const entry = async (cuid: string, body: string, site?: string) => {
    const content = await encryptVaultField(body, key)
    return {
      cuid,
      ...(await encryptHeader(
        {
          title: cuid,
          icon: 'key',
          favorite: true,
          tags: ['Work'],
          site,
        },
        key,
      )),
      encryptedBody: content.ciphertext,
      clientIv: content.iv,
      createdAt: '2026-12-01T00:00:00.000Z',
    }
  }
  const run = async (signal = new AbortController().signal) => {
    client.setQueryData(['vault', 'list'], items)
    const ids = items.map(({ cuid }) => cuid)
    const state = { running: true }
    void backfillSites(client, ids, signal).finally(
      () => (state.running = false),
    )
    while (state.running) {
      await vi.advanceTimersByTimeAsync(BACKFILL_DELAY_MS)
      // Web Crypto settles outside the fake clock.
      await new Promise((resolve) => setImmediate(resolve))
    }
  }

  beforeEach(async () => {
    vi.resetAllMocks()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const hex = generateRandomKey()
    key = await importRawKey(hex)
    await vaultKeyStore.unlock(hex, {
      version: null,
      accountId: null,
      authVersion: 2,
    })
    client = new QueryClient()
    getItem.mockImplementation((id) =>
      Promise.resolve(items.find(({ cuid }) => cuid === id)!),
    )
    updateHeader.mockResolvedValue(undefined)
    vi.mocked(inOneTab).mockImplementation((job) => job())
    vi.mocked(updateInBackground).mockImplementation(async (job) => {
      await job()
      return true
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('adds the site, keeps the rest and names the header it replaces', async () => {
    items = [await entry('github', login('https://github.com/login'))]
    const [original] = items
    await run()

    const [id, payload] = updateHeader.mock.calls[0]
    expect(id).toBe('github')
    expect(payload.expectedHeaderIv).toBe(original.clientHeaderIv)
    expect(JSON.stringify(payload)).not.toContain('github.com')
    const text = await decryptVaultField(
      payload.encryptedHeader,
      payload.clientHeaderIv,
      key,
    )
    expect(parseHeader(text, false)).toEqual({
      title: 'github',
      icon: 'key',
      favorite: true,
      tags: ['Work'],
      site: 'github.com',
    })
    expect(
      client.getQueryData<VaultItem[]>(['vault', 'list'])?.[0],
    ).toMatchObject({
      encryptedHeader: payload.encryptedHeader,
      clientHeaderIv: payload.clientHeaderIv,
      clientIv: original.clientIv,
    })
  })

  it('handles a legacy entry whose header shares the body IV', async () => {
    const title = await encryptVaultField('Old title', key)
    items = [
      {
        cuid: 'legacy',
        encryptedHeader: title.ciphertext,
        encryptedBody: title.ciphertext,
        clientIv: title.iv,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    await run()
    const payload = updateHeader.mock.calls[0][1]
    expect(payload.expectedHeaderIv).toBe(title.iv)
    const text = await decryptVaultField(
      payload.encryptedHeader,
      payload.clientHeaderIv,
      key,
    )
    expect(parseHeader(text, false)).toMatchObject({
      title: 'Old title',
      site: '',
    })
  })

  it('leaves unreadable and up-to-date entries alone', async () => {
    const done = await entry('done', login('https://a.com'), 'a.com')
    const broken = await entry('broken', login('https://b.com'))
    items = [done, { ...broken, encryptedBody: 'AAAA' }]
    await run()
    expect(getItem).toHaveBeenCalledTimes(2)
    expect(updateHeader).not.toHaveBeenCalled()
  })

  it('lets a newer edit win and goes on, but stops at the rate limit', async () => {
    items = await Promise.all(
      ['a', 'b', 'c'].map((id) => entry(id, login(`https://${id}.com`))),
    )
    updateHeader
      .mockRejectedValueOnce(httpError(409))
      .mockRejectedValueOnce(httpError(429))
    await run()
    expect(updateHeader.mock.calls.map(([id]) => id)).toEqual(['a', 'b'])
    expect(client.getQueryData(['vault', 'list'])).toEqual(items)
  })

  it('waits while a password change is open, without skipping the entry', async () => {
    items = [await entry('github', login('https://github.com'))]
    vi.mocked(updateInBackground)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
    await run()
    expect(updateInBackground).toHaveBeenCalledTimes(3)
    expect(updateHeader).toHaveBeenCalledTimes(1)
  })

  it('ends quietly when the page closes before its turn', async () => {
    const controller = new AbortController()
    controller.abort()
    vi.mocked(inOneTab).mockRejectedValue(controller.signal.reason)
    await expect(
      backfillSites(client, ['github'], controller.signal),
    ).resolves.toBeUndefined()
  })

  it('leaves nothing decrypted in the cache if the vault locks meanwhile', async () => {
    items = [await entry('github', login('https://github.com'))]
    updateHeader.mockImplementation(() => {
      vaultKeyStore.clearKey()
      client.clear()
      return Promise.resolve()
    })
    await run()
    expect(updateHeader).toHaveBeenCalledTimes(1)
    expect(client.getQueryCache().getAll()).toEqual([])
  })

  it('stops when the vault locks or the page closes', async () => {
    items = [await entry('github', login('https://github.com'))]
    const controller = new AbortController()
    controller.abort()
    await run(controller.signal)
    vi.spyOn(vaultKeyStore, 'getKey').mockReturnValue(null)
    await run()
    expect(getItem).not.toHaveBeenCalled()
  })
})
