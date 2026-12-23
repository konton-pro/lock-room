// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { VaultDetailModal } from './vault-detail-modal'
import { serializeVaultBody } from '@/lib/vault-body'

describe('VaultDetailModal delete action', () => {
  it('calls the delete handler from the detail footer', () => {
    const onRequestDelete = vi.fn()

    render(
      <VaultDetailModal
        isOpen
        onClose={vi.fn()}
        title="SECRET_ENTRY"
        body="body-secret"
        createdAt="2026-04-05T00:00:00.000Z"
        formattedId="VT-1234"
        revealed
        onToggleReveal={vi.fn()}
        isLoading={false}
        isDecryptFailed={false}
        copied={false}
        onCopy={vi.fn(async () => undefined)}
        onRequestDelete={onRequestDelete}
        isDeleting={false}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '[ DELETE_ENTRY ]' }))

    expect(onRequestDelete).toHaveBeenCalledTimes(1)
  })

  it('blocks a second delete click while the request is pending', () => {
    const onRequestDelete = vi.fn()

    render(
      <VaultDetailModal
        isOpen
        onClose={vi.fn()}
        title="SECRET_ENTRY"
        body="body-secret"
        createdAt="2026-04-05T00:00:00.000Z"
        formattedId="VT-1234"
        revealed
        onToggleReveal={vi.fn()}
        isLoading={false}
        isDecryptFailed={false}
        copied={false}
        onCopy={vi.fn(async () => undefined)}
        onRequestDelete={onRequestDelete}
        isDeleting
      />,
    )

    const button = screen.getByRole('button', { name: '[ DELETING ]' })
    fireEvent.click(button)

    expect(button.hasAttribute('disabled')).toBe(true)
    expect(onRequestDelete).not.toHaveBeenCalled()
  })
})

describe('VaultDetailModal edit action', () => {
  afterEach(cleanup)

  const props = {
    isOpen: true,
    onClose: vi.fn(),
    title: 'SECRET_ENTRY',
    body: 'body-secret',
    createdAt: '2026-04-05T00:00:00.000Z',
    formattedId: 'VT-1234',
    revealed: true,
    onToggleReveal: vi.fn(),
    isLoading: false,
    isDecryptFailed: false,
    copied: false,
    onCopy: vi.fn(async () => undefined),
    onRequestDelete: vi.fn(),
    isDeleting: false,
  }

  it('calls the edit handler from the detail footer', () => {
    const onEdit = vi.fn()
    render(<VaultDetailModal {...props} onEdit={onEdit} />)

    fireEvent.click(screen.getByRole('button', { name: 'Edit entry' }))

    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('hides the edit action without a handler or a readable title', () => {
    const { rerender } = render(<VaultDetailModal {...props} />)
    expect(screen.queryByRole('button', { name: 'Edit entry' })).toBeNull()

    rerender(<VaultDetailModal {...props} title={null} onEdit={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Edit entry' })).toBeNull()
  })

  it('renders structured fields per entry type and copies individual fields', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const clipboardSpy = vi
      .spyOn(window, 'navigator', 'get')
      .mockReturnValue(
        Object.assign(Object.create(navigator), { clipboard: { writeText } }),
      )

    const loginBody = serializeVaultBody({
      type: 'login',
      username: 'octocat@github.com',
      password: 'gh-password-123',
      url: 'https://github.com',
      notes: 'Work account',
    })

    render(<VaultDetailModal {...props} body={loginBody} />)

    expect(screen.getByText('Login')).toBeTruthy()
    expect(screen.getByText('octocat@github.com')).toBeTruthy()
    expect(screen.getByText('gh-password-123')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'https://github.com' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Copy Username' }))
    expect(writeText).toHaveBeenCalledWith('octocat@github.com')

    clipboardSpy.mockRestore()
  })

  it('renders formatted card details cleanly when revealed', () => {
    const cardBody = serializeVaultBody({
      type: 'card',
      cardholder: 'David Oliveira',
      number: '4242424242424242',
      expiry: '12/29',
      cvv: '731',
      url: 'https://bank.example.com',
      notes: '',
    })

    render(<VaultDetailModal {...props} body={cardBody} />)

    expect(screen.getByText('Card')).toBeTruthy()
    expect(screen.getAllByText('David Oliveira').length).toBeGreaterThanOrEqual(
      1,
    )
    expect(
      screen.getAllByText('4242 4242 4242 4242').length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('12/29').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('731')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'https://bank.example.com' }),
    ).toBeTruthy()
  })

  it('renders highlighted API key token box with copy confirmation', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const clipboardSpy = vi
      .spyOn(window, 'navigator', 'get')
      .mockReturnValue(
        Object.assign(Object.create(navigator), { clipboard: { writeText } }),
      )

    const apiBody = serializeVaultBody({
      type: 'api_key',
      key: 'sk_live_demo_token_99',
      prefix: 'Authorization: Bearer',
      endpoint: 'https://api.stripe.com',
      notes: 'Billing scope',
    })

    render(<VaultDetailModal {...props} body={apiBody} />)

    expect(screen.getByText('API Key')).toBeTruthy()
    expect(screen.getByText('sk_live_demo_token_99')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Copy API key' }))
    expect(writeText).toHaveBeenCalledWith('sk_live_demo_token_99')
    expect(await screen.findByText(/Copied API key/i)).toBeTruthy()

    clipboardSpy.mockRestore()
  })
})
