// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './dashboard-page'
import {
  getVaultItem,
  listVaultItems,
  updateVaultHeader,
} from '@/services/vault'
import { decryptVaultTitle } from '@/hooks/vault-card-utils'
import type * as VaultCardUtils from '@/hooks/vault-card-utils'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import { parseHeader } from '@/lib/vault-header'
import { vaultKeyStore } from '@/stores/vault-key-store'
import type { VaultListItem } from '@/services/vault'
import type { VaultHeader } from '@/lib/vault-header'

vi.mock('@/services/vault', () => ({
  listVaultItems: vi.fn(),
  getVaultItem: vi.fn(),
  createVaultItem: vi.fn(),
  deleteVaultItem: vi.fn(),
  updateVaultHeader: vi.fn(),
  updateVaultItem: vi.fn(),
}))

vi.mock('@/hooks/vault-card-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof VaultCardUtils>()
  return {
    ...actual,
    decryptVaultTitle: vi.fn(),
  }
})

vi.mock('./dashboard-topbar', () => ({
  DashboardTopBar: () => <header>topbar</header>,
}))

vi.mock('@/components/landing/vault-art', () => ({
  VaultArt: () => <div data-testid="vault-art" />,
}))

const listVaultItemsMock = vi.mocked(listVaultItems)
const getVaultItemMock = vi.mocked(getVaultItem)
const updateVaultHeaderMock = vi.mocked(updateVaultHeader)
const decryptVaultTitleMock = vi.mocked(decryptVaultTitle)

const sampleItems: VaultListItem[] = [
  {
    cuid: 'entry-0001-a1b2',
    encryptedHeader: 'enc-1',
    clientIv: 'iv-1',
    clientHeaderIv: 'hiv-1',
    createdAt: '2026-06-10T10:00:00.000Z',
  },
  {
    cuid: 'entry-0002-c3d4',
    encryptedHeader: 'enc-2',
    clientIv: 'iv-2',
    clientHeaderIv: 'hiv-2',
    createdAt: '2026-06-11T10:00:00.000Z',
  },
  {
    cuid: 'entry-0003-e5f6',
    encryptedHeader: 'enc-3',
    clientIv: 'iv-3',
    clientHeaderIv: 'hiv-3',
    createdAt: '2026-06-12T10:00:00.000Z',
  },
  {
    cuid: 'entry-0004-99aa',
    encryptedHeader: 'enc-4',
    clientIv: 'iv-4',
    clientHeaderIv: 'hiv-4',
    createdAt: '2026-06-13T10:00:00.000Z',
  },
]

const decryptedHeaders: Record<string, VaultHeader> = {
  'entry-0001-a1b2': {
    title: 'Cartão de Crédito',
    icon: 'auto',
    favorite: true,
    tags: ['Finance'],
  },
  'entry-0002-c3d4': {
    title: 'Café da Manhã',
    icon: 'auto',
    favorite: false,
    tags: ['Personal'],
  },
  'entry-0003-e5f6': {
    title: 'Ação Corporativa',
    icon: 'auto',
    favorite: false,
    tags: ['Work', 'Finance'],
  },
  'entry-0004-99aa': {
    title: 'GitHub Enterprise',
    icon: 'auto',
    favorite: false,
    tags: ['Work'],
  },
}

const renderDashboard = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>,
  )
}

describe('DashboardPage title search', () => {
  beforeEach(() => {
    listVaultItemsMock.mockResolvedValue(sampleItems)
    decryptVaultTitleMock.mockImplementation(
      async (item) => decryptedHeaders[item.cuid],
    )
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('filters locally as you type without case or accent sensitivity and without extra API calls', async () => {
    renderDashboard()

    expect(await screen.findByText('Cartão de Crédito')).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(4)
    expect(listVaultItemsMock).toHaveBeenCalledTimes(1)
    expect(decryptVaultTitleMock).toHaveBeenCalledTimes(4)

    const searchInput = screen.getByRole('searchbox', {
      name: 'Search entries',
    })

    fireEvent.change(searchInput, { target: { value: 'cartao' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Cartão de Crédito')).toBeTruthy()
    expect(screen.queryByText('GitHub Enterprise')).toBeNull()

    fireEvent.change(searchInput, { target: { value: '  CAFE ' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Café da Manhã')).toBeTruthy()

    fireEvent.change(searchInput, { target: { value: 'açao' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Ação Corporativa')).toBeTruthy()

    fireEvent.change(searchInput, { target: { value: 'GITHUB' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('GitHub Enterprise')).toBeTruthy()

    // Filtering stays completely client-side: no extra API calls or re-decryption.
    expect(listVaultItemsMock).toHaveBeenCalledTimes(1)
    expect(getVaultItemMock).not.toHaveBeenCalled()
    expect(decryptVaultTitleMock).toHaveBeenCalledTimes(4)
  })

  it('shows an entry the extension added, and keeps the list if a refresh fails', async () => {
    const [added, ...others] = sampleItems
    listVaultItemsMock.mockResolvedValueOnce(others)
    renderDashboard()
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3))

    // The popup takes the focus, but the page stays visible.
    fireEvent.focus(window)
    expect(
      await screen.findByText(decryptedHeaders[added.cuid].title),
    ).toBeTruthy()
    expect(listVaultItemsMock).toHaveBeenCalledTimes(2)

    listVaultItemsMock.mockRejectedValueOnce(new Error('offline'))
    fireEvent.focus(window)
    await waitFor(() => expect(listVaultItemsMock).toHaveBeenCalledTimes(3))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.getAllByRole('article')).toHaveLength(4)
  })

  it('shows a clear empty state when nothing matches and resets on Clear search or Escape', async () => {
    renderDashboard()
    expect(await screen.findByText('GitHub Enterprise')).toBeTruthy()

    const searchInput = screen.getByRole<HTMLInputElement>('searchbox', {
      name: 'Search entries',
    })

    fireEvent.change(searchInput, { target: { value: 'inexistente' } })

    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.getByText('No matching entries.')).toBeTruthy()
    expect(screen.getByText('No entries match “inexistente”.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))

    expect(searchInput.value).toBe('')
    expect(document.activeElement).toBe(searchInput)
    expect(screen.getAllByRole('article')).toHaveLength(4)

    fireEvent.change(searchInput, { target: { value: 'cafe' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)

    fireEvent.keyDown(searchInput, { key: 'Escape' })
    expect(searchInput.value).toBe('')
    expect(screen.getAllByRole('article')).toHaveLength(4)
  })

  it('focuses the search input via keyboard shortcuts without hijacking editable fields or modals', async () => {
    renderDashboard()
    expect(await screen.findByText('GitHub Enterprise')).toBeTruthy()

    const searchInput = screen.getByRole<HTMLInputElement>('searchbox', {
      name: 'Search entries',
    })
    expect(document.activeElement).not.toBe(searchInput)

    // '/' focuses the search input from outside editable controls.
    fireEvent.keyDown(document, { key: '/' })
    expect(document.activeElement).toBe(searchInput)

    searchInput.blur()
    expect(document.activeElement).not.toBe(searchInput)

    // Ctrl+K / Cmd+K also focuses the search input.
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(document.activeElement).toBe(searchInput)

    searchInput.blur()

    // '/' does not steal focus while typing in another input.
    const externalInput = document.createElement('input')
    document.body.appendChild(externalInput)
    externalInput.focus()
    fireEvent.keyDown(externalInput, { key: '/' })
    expect(document.activeElement).toBe(externalInput)
    externalInput.remove()

    // Shortcuts do not focus search while a modal is open.
    fireEvent.click(screen.getByRole('button', { name: 'New entry' }))
    fireEvent.keyDown(document, { key: '/' })
    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    expect(document.activeElement).not.toBe(searchInput)
  })

  it('shows a dedicated Favorites section and filters by tag alongside title search', async () => {
    renderDashboard()
    expect(await screen.findByText('Cartão de Crédito')).toBeTruthy()

    const favoritesSection = screen.getByRole('region', { name: 'Favorites' })
    expect(within(favoritesSection).getByText('Cartão de Crédito')).toBeTruthy()
    expect(within(favoritesSection).getAllByRole('article')).toHaveLength(1)

    const otherEntriesSection = screen.getByRole('region', {
      name: 'Vault entries',
    })
    expect(within(otherEntriesSection).getAllByRole('article')).toHaveLength(3)

    const tagBar = screen.getByRole('group', { name: 'Filter by tag' })
    fireEvent.click(within(tagBar).getByRole('button', { name: /#Work/ }))

    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByText('Ação Corporativa')).toBeTruthy()
    expect(screen.getByText('GitHub Enterprise')).toBeTruthy()
    expect(screen.queryByText('Cartão de Crédito')).toBeNull()

    const searchInput = screen.getByRole<HTMLInputElement>('searchbox', {
      name: 'Search entries',
    })
    fireEvent.change(searchInput, { target: { value: 'acao' } })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Ação Corporativa')).toBeTruthy()

    fireEvent.change(searchInput, { target: { value: 'cafe' } })
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.getByText('No entries match “cafe” in #Work.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(searchInput.value).toBe('')
    expect(screen.getAllByRole('article')).toHaveLength(4)
  })

  it('toggles favorites and edits tags via PATCH /vault/:id/header with encrypted v2 payloads', async () => {
    const masterKey = generateRandomKey()
    const cryptoKey = await importRawKey(masterKey)
    await vaultKeyStore.unlock(masterKey, {
      version: null,
      accountId: null,
      authVersion: 2,
    })
    updateVaultHeaderMock.mockResolvedValue(undefined)

    renderDashboard()
    expect(await screen.findByText('GitHub Enterprise')).toBeTruthy()

    const githubCard = screen
      .getByRole('heading', { name: 'GitHub Enterprise' })
      .closest('article')!
    fireEvent.click(
      within(githubCard).getByRole('button', { name: 'Add to favorites' }),
    )

    await waitFor(() => expect(updateVaultHeaderMock).toHaveBeenCalledTimes(1))
    const [favId, favPayload] = updateVaultHeaderMock.mock.calls[0]
    expect(favId).toBe('entry-0004-99aa')
    expect(JSON.stringify(favPayload)).not.toContain('GitHub Enterprise')

    const parsedFav = parseHeader(
      await decryptVaultField(
        favPayload.encryptedHeader,
        favPayload.clientHeaderIv,
        cryptoKey,
      ),
      false,
    )
    expect(parsedFav).toEqual({
      title: 'GitHub Enterprise',
      icon: 'auto',
      favorite: true,
      tags: ['Work'],
    })

    // GitHub Enterprise now appears in the Favorites section.
    const favoritesSection = screen.getByRole('region', { name: 'Favorites' })
    expect(within(favoritesSection).getByText('GitHub Enterprise')).toBeTruthy()

    // Open details and add + remove tags via PATCH /vault/:id/header.
    fireEvent.click(
      screen.getByRole('button', { name: 'Open details for VT-99AA' }),
    )
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByLabelText('New tag'), {
      target: { value: 'Cloud' },
    })
    fireEvent.click(dialog.getByRole('button', { name: 'Add tag' }))

    await waitFor(() => expect(updateVaultHeaderMock).toHaveBeenCalledTimes(2))
    const [, addTagPayload] = updateVaultHeaderMock.mock.calls[1]
    expect(
      parseHeader(
        await decryptVaultField(
          addTagPayload.encryptedHeader,
          addTagPayload.clientHeaderIv,
          cryptoKey,
        ),
        false,
      ).tags,
    ).toEqual(['Work', 'Cloud'])

    fireEvent.click(dialog.getByRole('button', { name: 'Remove tag Work' }))
    await waitFor(() => expect(updateVaultHeaderMock).toHaveBeenCalledTimes(3))
    const [, removeTagPayload] = updateVaultHeaderMock.mock.calls[2]
    expect(
      parseHeader(
        await decryptVaultField(
          removeTagPayload.encryptedHeader,
          removeTagPayload.clientHeaderIv,
          cryptoKey,
        ),
        false,
      ).tags,
    ).toEqual(['Cloud'])
  })
})
