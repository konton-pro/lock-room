// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import {
  prepareChange,
  submitChange,
  resolveChange,
} from '@/services/password-change'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { wrapMasterKey } from '@/lib/crypto/master-key'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { decryptVaultField, encryptVaultField } from '@/lib/crypto/vault-crypto'
import { loadAutoLockMinutes, resetAutoLockMinutes } from '@/lib/auto-lock'
import { pauseBackgroundUpdates } from '@/lib/vault-locks'
import { SecurityPage } from './security-page'

const holdsKey = async (hex: string) => {
  const current = vaultKeyStore.getKey()
  if (!current) return false
  const probe = await encryptVaultField('probe', await importRawKey(hex))
  return decryptVaultField(probe.ciphertext, probe.iv, current).then(
    () => true,
    () => false,
  )
}

vi.mock('@/services/password-change', () => ({
  prepareChange: vi.fn(),
  submitChange: vi.fn(),
  resolveChange: vi.fn(),
}))
vi.mock('@/lib/vault-locks', () => ({ pauseBackgroundUpdates: vi.fn() }))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useBlocker: () => {},
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/components/landing/vault-art', () => ({ VaultArt: () => null }))

const currentPassword = 'current-password'
const changeId = crypto.randomUUID()

const openForm = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }))

function fill() {
  openForm()
  for (const [name, value] of [
    ['Current password', currentPassword],
    ['New password', 'new-password'],
    ['Confirm new password', 'new-password'],
  ])
    fireEvent.change(screen.getByLabelText(name), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
}

async function confirm() {
  const button = await screen.findByRole(
    'button',
    { name: 'Confirm password change' },
    { timeout: 4000 },
  )
  expect(button.hasAttribute('disabled')).toBe(true)
  expect(submitChange).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button)
}

describe('Security settings', () => {
  let oldKey: string
  const resume = vi.fn()
  beforeEach(async () => {
    vi.resetAllMocks()
    resetAutoLockMinutes()
    vi.mocked(pauseBackgroundUpdates).mockResolvedValue(resume)
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
    oldKey = generateRandomKey()
    await vaultKeyStore.unlock(oldKey, {
      version: null,
      accountId: null,
      authVersion: 1,
    })
    vi.mocked(prepareChange).mockResolvedValue({
      ...(await wrapMasterKey(oldKey, currentPassword)),
      changeId,
      previousVersion: null,
      entries: [],
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SecurityPage />
      </QueryClientProvider>,
    )
  })
  afterEach(cleanup)

  it('shows the settings link and validates fields before fetching the vault', () => {
    fireEvent.click(screen.getByRole('button', { name: /Settings for/ }))
    expect(
      screen.getByRole('link', { name: /Security/ }).getAttribute('href'),
    ).toBe('/settings/security')
    expect(screen.queryByLabelText('Current password')).toBeNull()
    openForm()
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(screen.getAllByRole('alert')).toHaveLength(3)
    expect(prepareChange).not.toHaveBeenCalled()
  })
  it('closes the form without keeping what was typed', () => {
    openForm()
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: currentPassword },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Current password')).toBeNull()
    openForm()
    expect(
      screen.getByLabelText<HTMLInputElement>('Current password').value,
    ).toBe('')
  })
  it('allows cancelling before the one-time key is acknowledged', async () => {
    fill()
    fireEvent.click(
      await screen.findByText('Cancel password change', {}, { timeout: 4000 }),
    )
    expect(submitChange).not.toHaveBeenCalled()
    expect(await holdsKey(oldKey)).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('pauses background updates from before the snapshot until it ends', async () => {
    fill()
    const cancel = await screen.findByText(
      'Cancel password change',
      {},
      { timeout: 4000 },
    )
    const [paused] = vi.mocked(pauseBackgroundUpdates).mock.invocationCallOrder
    const [read] = vi.mocked(prepareChange).mock.invocationCallOrder
    expect(paused).toBeLessThan(read)
    expect(resume).not.toHaveBeenCalled()
    fireEvent.click(cancel)
    expect(resume).toHaveBeenCalledTimes(1)
  })
  it('blocks retries until the server confirms a lost response and swaps the session key', async () => {
    vi.mocked(submitChange).mockRejectedValue(new Error('offline'))
    vi.mocked(resolveChange)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ status: 'committed' })
    fill()
    await confirm()
    const check = await screen.findByText('Check status')
    expect(screen.queryByLabelText('New password')).toBeNull()
    expect(vaultKeyStore.getKey()).toBeNull()
    fireEvent.click(check)
    await screen.findByText('Password changed.')
    expect(submitChange).toHaveBeenCalledTimes(1)
    expect(await holdsKey(oldKey)).toBe(false)
    expect(vaultKeyStore.getVersion()).toBe(changeId)
  })
  it('restores the old key after a confirmed rollback', async () => {
    vi.mocked(submitChange).mockRejectedValue(new Error('offline'))
    vi.mocked(resolveChange).mockResolvedValue({ status: 'unchanged' })
    fill()
    await confirm()
    await screen.findByText(/vault are unchanged/)
    expect(await holdsKey(oldKey)).toBe(true)
  })
  it('lets the user configure the auto-lock timeout', () => {
    const select = screen.getByLabelText<HTMLSelectElement>('Auto-lock')
    expect(select.value).toBe('15')
    fireEvent.change(select, { target: { value: '5' } })
    expect(select.value).toBe('5')
    expect(loadAutoLockMinutes()).toBe(5)
  })
})
