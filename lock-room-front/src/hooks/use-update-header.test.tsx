// @vitest-environment jsdom

import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { HTTPError } from 'ky'
import type { NormalizedOptions } from 'ky'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import { encryptHeader, parseHeader } from '@/lib/vault-header'
import type { VaultHeader } from '@/lib/vault-header'
import type * as vaultQueries from '@/queries/vault'
import { getVaultItem } from '@/services/vault'
import type * as vaultService from '@/services/vault'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { useUpdateHeader } from './use-update-header'

const updateHeaderMock = vi.fn()

vi.mock('@/services/vault', async (importOriginal) => ({
  ...(await importOriginal<typeof vaultService>()),
  getVaultItem: vi.fn(),
}))
const getItem = vi.mocked(getVaultItem)

vi.mock('@/queries/vault', async (importOriginal) => {
  const original = await importOriginal<typeof vaultQueries>()
  return {
    ...original,
    vaultMutations: {
      ...original.vaultMutations,
      updateHeader: () => ({
        mutationFn: (variables: unknown) => updateHeaderMock(variables),
      }),
    },
  }
})

const listItem = (cuid: string): VaultListItem => ({
  cuid,
  encryptedHeader: 'old-header',
  clientIv: 'old-iv',
  clientHeaderIv: 'old-header-iv',
  createdAt: '2026-04-05T00:00:00.000Z',
})

describe('useUpdateHeader', () => {
  let key: CryptoKey

  beforeEach(async () => {
    updateHeaderMock.mockReset()
    getItem.mockReset()
    const masterKey = generateRandomKey()
    key = await importRawKey(masterKey)
    await vaultKeyStore.unlock(masterKey, {
      version: null,
      accountId: null,
      authVersion: 2,
    })
  })

  it('encrypts v2 header with favorite and tags via PATCH /vault/:id/header and updates caches', async () => {
    updateHeaderMock.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    queryClient.setQueryData(
      ['vault', 'list'],
      [listItem('entry-1'), listItem('entry-2')],
    )
    const onSaved = vi.fn()
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(
      () =>
        useUpdateHeader(
          listItem('entry-1'),
          {
            title: 'GitHub',
            icon: 'github',
            favorite: false,
            tags: [],
            site: 'github.com',
          },
          onSaved,
        ),
      { wrapper },
    )

    await act(async () => {
      result.current.mutate({
        favorite: true,
        tags: ['Work', ' Dev ', 'work'],
      })
    })
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))

    const { id, payload } = updateHeaderMock.mock.calls[0][0]
    expect(id).toBe('entry-1')
    expect(payload.expectedHeaderIv).toBe('old-header-iv')
    expect(JSON.stringify(payload)).not.toContain('GitHub')
    expect(JSON.stringify(payload)).not.toContain('Work')
    expect(JSON.stringify(payload)).not.toContain('favorite')

    const decrypted = await decryptVaultField(
      payload.encryptedHeader,
      payload.clientHeaderIv,
      key,
    )
    expect(JSON.parse(decrypted)).toMatchObject({ v: 2 })
    expect(parseHeader(decrypted, false)).toEqual({
      title: 'GitHub',
      icon: 'github',
      favorite: true,
      tags: ['Work', 'Dev'],
      site: 'github.com',
    })

    const items = queryClient.getQueryData<VaultListItem[]>(['vault', 'list'])
    expect(items?.[0]).toMatchObject({
      encryptedHeader: payload.encryptedHeader,
      clientHeaderIv: payload.clientHeaderIv,
    })
    expect(
      queryClient.getQueryData([
        'vault',
        'title',
        'entry-1',
        payload.clientHeaderIv,
      ]),
    ).toEqual({
      title: 'GitHub',
      icon: 'github',
      favorite: true,
      tags: ['Work', 'Dev'],
      site: 'github.com',
    })
  })

  describe('when another tab changed the entry', () => {
    const stale: VaultHeader = {
      title: 'Shop',
      icon: 'auto',
      favorite: false,
      tags: [],
      site: 'old.com',
    }
    const refused = (status: number) =>
      new HTTPError(
        new Response(null, { status }),
        new Request('http://localhost'),
        {} as NormalizedOptions,
      )
    const setup = () => {
      const queryClient = new QueryClient()
      queryClient.setQueryData(['vault', 'list'], [listItem('entry-1')])
      const { result } = renderHook(
        () => useUpdateHeader(listItem('entry-1'), stale),
        {
          wrapper: ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          ),
        },
      )
      return { queryClient, result }
    }

    it('keeps the new title and site and adds only its own change', async () => {
      const edited = { ...stale, title: 'New shop', site: 'new.com' }
      const saved = await encryptHeader(edited, key)
      getItem.mockResolvedValue({
        ...listItem('entry-1'),
        ...saved,
        clientIv: 'new-iv',
        encryptedBody: 'new-body',
      })
      updateHeaderMock
        .mockRejectedValueOnce(refused(409))
        .mockResolvedValue(undefined)
      const { queryClient, result } = setup()
      act(() => result.current.mutate({ favorite: true }))
      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      const { payload } = updateHeaderMock.mock.calls[1][0]
      expect(payload.expectedHeaderIv).toBe(saved.clientHeaderIv)
      const text = await decryptVaultField(
        payload.encryptedHeader,
        payload.clientHeaderIv,
        key,
      )
      expect(parseHeader(text, false)).toEqual({ ...edited, favorite: true })
      const [item] = queryClient.getQueryData<VaultListItem[]>([
        'vault',
        'list',
      ])!
      // The new body IV makes the page read the body again.
      expect(item).toMatchObject({
        clientHeaderIv: payload.clientHeaderIv,
        clientIv: 'new-iv',
      })
      expect(item).not.toHaveProperty('encryptedBody')
    })

    it('tries again once only, and not after other errors', async () => {
      getItem.mockResolvedValue({
        ...listItem('entry-1'),
        ...(await encryptHeader(stale, key)),
        encryptedBody: 'body',
      })
      updateHeaderMock.mockRejectedValue(refused(409))
      const { result } = setup()
      act(() => result.current.mutate({ favorite: true }))
      await waitFor(() => expect(result.current.isError).toBe(true))
      expect(updateHeaderMock).toHaveBeenCalledTimes(2)

      updateHeaderMock.mockReset().mockRejectedValue(refused(500))
      const other = setup()
      act(() => other.result.current.mutate({ favorite: true }))
      await waitFor(() => expect(other.result.current.isError).toBe(true))
      expect(updateHeaderMock).toHaveBeenCalledTimes(1)
    })
  })
})
