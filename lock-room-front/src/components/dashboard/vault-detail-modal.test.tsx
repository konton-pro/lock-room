// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { VaultDetailModal } from './vault-detail-modal'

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
})
