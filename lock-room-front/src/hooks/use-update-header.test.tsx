// @vitest-environment jsdom

import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import { parseHeader } from '@/lib/vault-header'
import type * as vaultQueries from '@/queries/vault'
import type { VaultListItem } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { useUpdateHeader } from './use-update-header'

const updateHeaderMock = vi.fn()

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
    const { result } = renderHook(() => useUpdateHeader('entry-1', onSaved), {
      wrapper,
    })

    await act(async () => {
      result.current.mutate({
        title: 'GitHub',
        icon: 'github',
        favorite: true,
        tags: ['Work', ' Dev ', 'work'],
        site: 'github.com',
      })
    })
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))

    const { id, payload } = updateHeaderMock.mock.calls[0][0]
    expect(id).toBe('entry-1')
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
})
