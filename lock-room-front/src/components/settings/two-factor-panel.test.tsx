// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HTTPError } from 'ky'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey } from '@/lib/crypto/keys'
import { confirmPassword } from '@/lib/opaque-reauth'
import { InvalidCredentialsError } from '@/lib/opaque-sign-in'
import {
  disableTwoFactor,
  enableTwoFactor,
  getTwoFactorStatus,
  startTwoFactorSetup,
} from '@/services/two-factor'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { TwoFactorPanel } from './two-factor-panel'

vi.mock('@tanstack/react-router', () => ({ Link: () => null }))
vi.mock('@/lib/opaque-reauth', () => ({ confirmPassword: vi.fn() }))
vi.mock('@/services/two-factor', () => ({
  disableTwoFactor: vi.fn(),
  enableTwoFactor: vi.fn(),
  getTwoFactorStatus: vi.fn(),
  replaceBackupCodes: vi.fn(),
  startTwoFactorSetup: vi.fn(),
  verifyLoginCode: vi.fn(),
}))

const httpError = (status: number, body?: object) =>
  new HTTPError(
    new Response(body && JSON.stringify(body), { status }),
    new Request('http://localhost'),
    {} as never,
  )

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))

const renderPanel = async (authVersion: 1 | 2 = 2) => {
  await vaultKeyStore.unlock(generateRandomKey(), {
    version: null,
    accountId: 'acc-1',
    authVersion,
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <TwoFactorPanel />
    </QueryClientProvider>,
  )
  return client
}

describe('TwoFactorPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })
  afterEach(() => {
    cleanup()
    vaultKeyStore.clearKey()
  })

  it('confirms the password, shows the QR code and hands over the backup codes', async () => {
    vi.mocked(getTwoFactorStatus).mockResolvedValue({
      enabled: false,
      backupCodesLeft: 0,
    })
    const client = await renderPanel()
    const heldSecrets = () =>
      JSON.stringify(
        client
          .getMutationCache()
          .getAll()
          .map(({ state }) => [state.variables, state.data]),
      )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Set up two-factor' }),
    )

    vi.mocked(confirmPassword).mockRejectedValueOnce(
      new InvalidCredentialsError(),
    )
    type('Master password', 'wrong')
    press('Continue')
    expect(await screen.findByText('Incorrect master password.')).toBeTruthy()
    expect(startTwoFactorSetup).not.toHaveBeenCalled()

    vi.mocked(confirmPassword).mockResolvedValue('reauth-1')
    vi.mocked(startTwoFactorSetup).mockResolvedValue({
      secret: 'ABCDEFGH',
      uri: 'otpauth://totp/Lock%20Room:ada?secret=ABCDEFGH',
    })
    press('Continue')
    expect(await screen.findByRole('img', { name: /QR code/ })).toBeTruthy()
    expect(screen.getByText('ABCD EFGH')).toBeTruthy()
    expect(startTwoFactorSetup).toHaveBeenCalledWith('reauth-1')
    await vi.waitFor(() => expect(heldSecrets()).toBe('[]'))

    type('Verification code', '12a3')
    press('Turn on two-factor')
    expect(screen.getByText('Enter the full code.')).toBeTruthy()
    expect(enableTwoFactor).not.toHaveBeenCalled()

    vi.mocked(enableTwoFactor).mockRejectedValueOnce(httpError(403))
    type('Verification code', '123 456')
    press('Turn on two-factor')
    expect(await screen.findByText(/That code isn’t valid/)).toBeTruthy()

    vi.mocked(enableTwoFactor).mockResolvedValue({
      backupCodes: ['AAAAA-22222', 'BBBBB-33333'],
    })
    vi.mocked(getTwoFactorStatus).mockResolvedValue({
      enabled: true,
      backupCodesLeft: 2,
    })
    type('Verification code', '654321')
    press('Turn on two-factor')
    expect(await screen.findByText('AAAAA-22222')).toBeTruthy()
    expect(screen.queryByText('ABCD EFGH')).toBeNull()
    await vi.waitFor(() => expect(heldSecrets()).toBe('[]'))

    press('I’ve saved them')
    expect(screen.queryByText('AAAAA-22222')).toBeNull()
    expect(await screen.findByText('2 backup codes left.')).toBeTruthy()
  })

  it('turns off with a backup code and explains the lock', async () => {
    vi.mocked(getTwoFactorStatus).mockResolvedValue({
      enabled: true,
      backupCodesLeft: 1,
    })
    await renderPanel()
    fireEvent.click(await screen.findByRole('button', { name: 'Turn off' }))
    press('Use a backup code')

    vi.mocked(disableTwoFactor).mockRejectedValueOnce(httpError(403))
    type('Backup code', 'bbbbb-33333')
    press('Turn off two-factor')
    expect(await screen.findByText(/backup code isn’t valid/)).toBeTruthy()

    vi.mocked(disableTwoFactor).mockRejectedValueOnce(
      httpError(429, { retryAfterSeconds: 14 * 60 + 5 }),
    )
    type('Backup code', 'aaaaa-22222')
    press('Turn off two-factor')
    expect(await screen.findByText(/Wait 15 minutes/)).toBeTruthy()

    vi.mocked(disableTwoFactor).mockResolvedValue(undefined)
    vi.mocked(getTwoFactorStatus).mockResolvedValue({
      enabled: false,
      backupCodesLeft: 0,
    })
    type('Backup code', 'aaaaa-22222')
    press('Turn off two-factor')
    expect(
      await screen.findByText('Two-factor authentication is off.'),
    ).toBeTruthy()
    expect(
      await screen.findByRole('button', { name: 'Set up two-factor' }),
    ).toBeTruthy()
  })

  it('asks to wait one minute when setup hits the per-minute limit', async () => {
    vi.mocked(getTwoFactorStatus).mockResolvedValue({
      enabled: false,
      backupCodesLeft: 0,
    })
    await renderPanel()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Set up two-factor' }),
    )
    vi.mocked(confirmPassword).mockRejectedValue(httpError(429))
    type('Master password', 'correct horse')
    press('Continue')
    expect(await screen.findByText(/Wait a minute/)).toBeTruthy()
  })

  it('asks v1 accounts to upgrade first', async () => {
    await renderPanel(1)
    expect(screen.getByText(/Upgrade your vault/)).toBeTruthy()
    expect(getTwoFactorStatus).not.toHaveBeenCalled()
  })
})
