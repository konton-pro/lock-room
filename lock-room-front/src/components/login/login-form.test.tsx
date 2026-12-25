// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HTTPError } from 'ky'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { signInWithOpaque } from '@/lib/opaque-sign-in'
import { LoginForm } from './login-form'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/components/landing/vault-art', () => ({ VaultArt: () => null }))
vi.mock('@/hooks/use-redirect-authenticated', () => ({
  useRedirectAuthenticated: () => undefined,
}))
vi.mock('@/lib/opaque-sign-in', () => ({
  signInWithOpaque: vi.fn(),
  InvalidCredentialsError: class extends Error {},
}))

const httpError = (status: number, body?: object) =>
  new HTTPError(
    new Response(body && JSON.stringify(body), { status }),
    new Request('http://localhost'),
    {} as never,
  )

const submitPassword = () => {
  fireEvent.change(screen.getByLabelText('Email address'), {
    target: { value: 'ada@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Master password'), {
    target: { value: 'correct horse' },
  })
  fireEvent.click(screen.getByRole('button', { name: /Access vault/ }))
}

const submitCode = async (value: string) => {
  fireEvent.change(await screen.findByLabelText('Verification code'), {
    target: { value },
  })
  fireEvent.click(screen.getByRole('button', { name: /Access vault/ }))
}

describe('Sign in', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoginForm />
      </QueryClientProvider>,
    )
  })
  afterEach(cleanup)

  it('goes straight to the vault without two-factor', async () => {
    vi.mocked(signInWithOpaque).mockResolvedValue({ legacy: false })
    submitPassword()
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/dashboard' }),
    )
  })

  it('asks for the code and only then opens the vault', async () => {
    const verifyCode = vi.fn().mockRejectedValueOnce(httpError(403))
    vi.mocked(signInWithOpaque).mockResolvedValue({ legacy: false, verifyCode })
    submitPassword()
    await submitCode('111111')
    expect(await screen.findByText(/That code isn’t valid/)).toBeTruthy()
    expect(navigate).not.toHaveBeenCalled()

    verifyCode.mockResolvedValueOnce(0)
    await submitCode('222222')
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: '/dashboard' }),
    )
    expect(verifyCode).toHaveBeenLastCalledWith('222222')
  })

  it('words the intro and the error for the kind of code', async () => {
    vi.mocked(signInWithOpaque).mockResolvedValue({
      legacy: false,
      verifyCode: vi.fn().mockRejectedValue(httpError(403)),
    })
    submitPassword()
    fireEvent.click(await screen.findByText('Use a backup code'))
    expect(screen.getByText(/Enter one of your backup codes/)).toBeTruthy()
    expect(screen.queryByText(/code from your authenticator app/)).toBeNull()

    fireEvent.change(screen.getByLabelText('Backup code'), {
      target: { value: 'aaaaa-22222' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Access vault/ }))
    expect(await screen.findByText(/backup code isn’t valid/)).toBeTruthy()

    fireEvent.click(screen.getByText('Use the authenticator app'))
    expect(screen.getByText(/code from your authenticator app/)).toBeTruthy()
  })

  it('says how long the account stays locked', async () => {
    const verifyCode = vi
      .fn()
      .mockRejectedValueOnce(httpError(429, { retryAfterSeconds: 3600 }))
      .mockRejectedValueOnce(httpError(429, { retryAfterSeconds: 86_000 }))
    vi.mocked(signInWithOpaque).mockResolvedValue({ legacy: false, verifyCode })
    submitPassword()
    await submitCode('111111')
    expect(await screen.findByText(/Wait 1 hour and/)).toBeTruthy()
    await submitCode('222222')
    expect(await screen.findByText(/Wait 24 hours and/)).toBeTruthy()
  })

  it('warns about wrong codes entered by someone else', async () => {
    vi.mocked(signInWithOpaque).mockResolvedValue({
      legacy: false,
      verifyCode: vi.fn().mockResolvedValue(12),
    })
    submitPassword()
    await submitCode('123456')
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /^12 wrong two-factor codes/,
    )
    expect(navigate).not.toHaveBeenCalled()
    const link = (name: RegExp) =>
      screen.getByRole('link', { name }).getAttribute('href')
    expect(link(/Change master password/)).toBe('/settings/security')
    expect(link(/It was me/)).toBe('/dashboard')
  })

  it('returns to an empty password field when the step expires', async () => {
    const verifyCode = vi.fn().mockRejectedValue(httpError(401))
    vi.mocked(signInWithOpaque).mockResolvedValue({ legacy: false, verifyCode })
    submitPassword()
    await submitCode('111111')
    expect(await screen.findByText(/took too long/)).toBeTruthy()
    expect(
      screen.getByLabelText<HTMLInputElement>('Master password').value,
    ).toBe('')
    expect(screen.getByLabelText<HTMLInputElement>('Email address').value).toBe(
      'ada@example.com',
    )
  })
})
