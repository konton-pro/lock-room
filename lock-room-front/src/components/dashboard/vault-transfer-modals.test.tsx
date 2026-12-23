// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExportVaultModal } from './export-vault-modal'
import { ImportVaultModal } from './import-vault-modal'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { encryptVaultField } from '@/lib/crypto/vault-crypto'
import { encryptHeader } from '@/lib/vault-header'
import { createVaultItem, getVaultItem, listVaultItems } from '@/services/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'

vi.mock('@/services/vault', () => ({
  listVaultItems: vi.fn(),
  getVaultItem: vi.fn(),
  createVaultItem: vi.fn(),
}))

const listVaultItemsMock = vi.mocked(listVaultItems)
const getVaultItemMock = vi.mocked(getVaultItem)
const createVaultItemMock = vi.mocked(createVaultItem)

describe('ExportVaultModal & ImportVaultModal', () => {
  let cryptoKey: CryptoKey

  beforeEach(async () => {
    vi.clearAllMocks()
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
    const masterKey = generateRandomKey()
    cryptoKey = await importRawKey(masterKey)
    await vaultKeyStore.unlock(masterKey, {
      version: null,
      accountId: 'acc-1',
      authVersion: 2,
    })
  })

  afterEach(() => {
    cleanup()
    vaultKeyStore.clearKey()
    vi.restoreAllMocks()
  })

  it('warns that exported JSON is plaintext, requires confirmation and downloads decrypted entries', async () => {
    const header = await encryptHeader(
      { title: 'Email', icon: 'mail', favorite: true, tags: ['Personal'] },
      cryptoKey,
    )
    const body = await encryptVaultField('mail-secret-123', cryptoKey)
    const vaultItem = {
      cuid: 'entry-1',
      ...header,
      encryptedBody: body.ciphertext,
      clientIv: body.iv,
      createdAt: '2026-06-15T00:00:00.000Z',
    }
    listVaultItemsMock.mockResolvedValue([vaultItem])
    getVaultItemMock.mockResolvedValue(vaultItem)

    let downloadedBlob: Blob | null = null
    const createObjectURL = vi.fn((blob: Blob) => {
      downloadedBlob = blob
      return 'blob:export-url'
    })
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    render(<ExportVaultModal itemCount={1} onClose={vi.fn()} />)

    expect(screen.getByText(/unencrypted JSON file/i)).toBeTruthy()
    const exportBtn = screen.getByRole('button', { name: /Export JSON/i })
    expect(exportBtn.hasAttribute('disabled')).toBe(true)

    fireEvent.click(screen.getByRole('checkbox'))
    expect(exportBtn.hasAttribute('disabled')).toBe(false)

    fireEvent.click(exportBtn)

    await waitFor(() =>
      expect(screen.getByText(/Exported/i).textContent).toContain('1 entry'),
    )
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export-url')
    expect(downloadedBlob).not.toBeNull()
    const exportedText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsText(downloadedBlob!)
    })
    expect(JSON.parse(exportedText).entries).toEqual([
      {
        title: 'Email',
        icon: 'mail',
        favorite: true,
        tags: ['Personal'],
        body: 'mail-secret-123',
        createdAt: '2026-06-15T00:00:00.000Z',
      },
    ])

    vi.unstubAllGlobals()
  })

  it('previews parsed entries before confirming, encrypts on import and lists skipped invalid rows', async () => {
    createVaultItemMock.mockResolvedValue({ cuid: 'new-1' })

    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    render(
      <QueryClientProvider client={queryClient}>
        <ImportVaultModal onClose={vi.fn()} />
      </QueryClientProvider>,
    )

    const csvContent = [
      'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp',
      'Work,1,login,GitHub,Main account,,0,https://github.com,dev,gh-pw-1,',
      ',0,login,Empty Entry,,,,,,',
    ].join('\n')

    const file = new File([csvContent], 'bitwarden.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => csvContent,
    })

    fireEvent.change(screen.getByLabelText('Import file'), {
      target: { files: [file] },
    })

    expect(await screen.findByText('Bitwarden CSV')).toBeTruthy()
    expect(screen.getByText('GitHub')).toBeTruthy()
    expect(screen.getByText('#Work')).toBeTruthy()
    expect(screen.getByText(/1 invalid row will be skipped/i)).toBeTruthy()
    expect(createVaultItemMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /Import 1 entry/i }))

    await waitFor(() =>
      expect(screen.getByText(/Imported/i).textContent).toContain('1 entry'),
    )
    expect(createVaultItemMock).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(createVaultItemMock.mock.calls[0][0])).not.toContain(
      'gh-pw-1',
    )
    expect(screen.getByText(/Row 3 \(Empty Entry\)/)).toBeTruthy()
    expect(screen.getByText(/Missing secret content/)).toBeTruthy()
    expect(invalidateSpy).toHaveBeenCalled()
  })
})
