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
import { useUpdateEntry } from './use-update-entry'

const updateMock = vi.fn()

vi.mock('@/queries/vault', async (importOriginal) => {
  const original = await importOriginal<typeof vaultQueries>()
  return {
    ...original,
    vaultMutations: {
      ...original.vaultMutations,
      update: () => ({
        mutationFn: (variables: unknown) => updateMock(variables),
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

describe('useUpdateEntry', () => {
  let masterKey: string

  let key: CryptoKey

  beforeEach(async () => {
    updateMock.mockReset()
    masterKey = generateRandomKey()
    key = await importRawKey(masterKey)
    await vaultKeyStore.unlock(masterKey, {
      version: null,
      accountId: null,
      authVersion: 1,
    })
  })

  it('sends only ciphertext with fresh, distinct IVs and refreshes the caches', async () => {
    updateMock.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    queryClient.setQueryData(
      ['vault', 'list'],
      [listItem('entry-1'), listItem('entry-2')],
    )
    const onSaved = vi.fn()
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useUpdateEntry('entry-1', onSaved), {
      wrapper,
    })

    await act(async () => {
      result.current.mutate({
        title: 'New title',
        icon: 'mail',
        favorite: true,
        tags: ['Work', 'Finance', 'work'],
        body: 'new secret',
      })
    })
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))

    const { id, payload } = updateMock.mock.calls[0][0]
    expect(id).toBe('entry-1')
    expect(JSON.stringify(payload)).not.toContain('new secret')
    expect(JSON.stringify(payload)).not.toContain('New title')
    expect(JSON.stringify(payload)).not.toContain('Finance')
    expect(payload.clientIv).not.toBe(payload.clientHeaderIv)

    const header = parseHeader(
      await decryptVaultField(
        payload.encryptedHeader,
        payload.clientHeaderIv,
        key,
      ),
      false,
    )
    expect(header).toEqual({
      title: 'New title',
      icon: 'mail',
      favorite: true,
      tags: ['Work', 'Finance'],
      site: '',
    })
    expect(
      await decryptVaultField(payload.encryptedBody, payload.clientIv, key),
    ).toBe('new secret')

    const items = queryClient.getQueryData<VaultListItem[]>(['vault', 'list'])
    expect(items?.[0]).toMatchObject({
      encryptedHeader: payload.encryptedHeader,
      clientHeaderIv: payload.clientHeaderIv,
      clientIv: payload.clientIv,
    })
    expect(items?.[1].encryptedHeader).toBe('old-header')
    expect(
      queryClient.getQueryData(['vault', 'body', 'entry-1', payload.clientIv]),
    ).toBe('new secret')
  })

  it('keeps the dialog open and the cache unchanged when saving fails', async () => {
    updateMock.mockRejectedValue(new Error('network'))
    const queryClient = new QueryClient()
    queryClient.setQueryData(['vault', 'list'], [listItem('entry-1')])
    const onSaved = vi.fn()
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useUpdateEntry('entry-1', onSaved), {
      wrapper,
    })

    await act(async () => {
      result.current.mutate({ title: 'T', icon: 'auto', body: 'b' })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(onSaved).not.toHaveBeenCalled()
    expect(
      queryClient.getQueryData<VaultListItem[]>(['vault', 'list'])?.[0]
        .encryptedHeader,
    ).toBe('old-header')
  })
})
