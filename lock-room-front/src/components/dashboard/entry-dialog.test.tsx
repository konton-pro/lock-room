// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EntryDialog } from './entry-dialog'
import { parseVaultBody, serializeVaultBody } from '@/lib/vault-body'

describe('EntryDialog (typed vault entries)', () => {
  afterEach(cleanup)

  it('creates a login entry with structured body and default icon', () => {
    const submit = vi.fn()
    render(<EntryDialog onClose={vi.fn()} submit={submit} />)

    fireEvent.change(screen.getByLabelText('Entry title'), {
      target: { value: 'GitHub Prod' },
    })
    fireEvent.change(screen.getByLabelText('Username or email'), {
      target: { value: 'david@konton.dev' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'gh-super-secret' },
    })
    fireEvent.change(screen.getByLabelText('Website URL'), {
      target: { value: 'https://github.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Add entry/i }))

    expect(submit).toHaveBeenCalledTimes(1)
    const draft = submit.mock.calls[0][0]
    expect(draft.title).toBe('GitHub Prod')
    expect(draft.icon).toBe('auto')
    expect(parseVaultBody(draft.body)).toEqual({
      legacy: false,
      entry: {
        type: 'login',
        username: 'david@konton.dev',
        password: 'gh-super-secret',
        url: 'https://github.com',
        notes: '',
      },
    })
  })

  it('switches to Card and API Key types with default icons per type', () => {
    const submit = vi.fn()
    const { rerender } = render(
      <EntryDialog onClose={vi.fn()} submit={submit} />,
    )

    fireEvent.change(screen.getByLabelText('Entry title'), {
      target: { value: 'Corporate Visa' },
    })
    const typeGroup = within(
      screen.getByRole('radiogroup', { name: 'Entry type' }),
    )
    fireEvent.click(typeGroup.getByRole('radio', { name: 'Card' }))
    fireEvent.change(screen.getByLabelText('Cardholder name'), {
      target: { value: 'David Oliveira' },
    })
    fireEvent.change(screen.getByLabelText('Card number'), {
      target: { value: '4242424242424242' },
    })
    fireEvent.change(screen.getByLabelText('Expiry (MM/YY)'), {
      target: { value: '12/29' },
    })
    fireEvent.change(screen.getByLabelText('CVV / CVC'), {
      target: { value: '731' },
    })
    fireEvent.change(screen.getByLabelText('Website URL'), {
      target: { value: 'https://bank.example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Add entry/i }))

    const cardDraft = submit.mock.calls[0][0]
    expect(cardDraft.icon).toBe('card')
    expect(parseVaultBody(cardDraft.body).entry).toEqual({
      type: 'card',
      cardholder: 'David Oliveira',
      number: '4242424242424242',
      expiry: '12/29',
      cvv: '731',
      url: 'https://bank.example.com',
      notes: '',
    })

    submit.mockReset()
    rerender(
      <EntryDialog
        key="api"
        onClose={vi.fn()}
        submit={submit}
        initialHeader={{
          title: 'Stripe Live',
          icon: 'key',
          favorite: false,
          tags: ['billing'],
        }}
        initialBody={serializeVaultBody({
          type: 'api_key',
          key: 'sk_live_initial',
          prefix: 'Authorization: Bearer',
          endpoint: 'https://api.stripe.com',
          notes: '',
        })}
      />,
    )

    expect(
      screen.getByLabelText<HTMLInputElement>('API key / token').value,
    ).toBe('sk_live_initial')
    fireEvent.change(screen.getByLabelText('API key / token'), {
      target: { value: 'sk_live_rotated' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }))

    const apiDraft = submit.mock.calls[0][0]
    expect(apiDraft.icon).toBe('key')
    expect(parseVaultBody(apiDraft.body).entry).toEqual({
      type: 'api_key',
      key: 'sk_live_rotated',
      prefix: 'Authorization: Bearer',
      endpoint: 'https://api.stripe.com',
      notes: '',
    })
  })

  it('opens legacy plaintext entries cleanly as Note when editing', () => {
    const submit = vi.fn()
    render(
      <EntryDialog
        onClose={vi.fn()}
        submit={submit}
        initialHeader={{
          title: 'Old Secret',
          icon: 'auto',
          favorite: false,
          tags: [],
        }}
        initialBody="legacy-plain-password"
      />,
    )

    const typeGroup = within(
      screen.getByRole('radiogroup', { name: 'Entry type' }),
    )
    expect(
      typeGroup
        .getByRole('radio', { name: 'Note' })
        .getAttribute('aria-checked'),
    ).toBe('true')
    expect(screen.getByLabelText<HTMLTextAreaElement>('Content').value).toBe(
      'legacy-plain-password',
    )
  })
})
