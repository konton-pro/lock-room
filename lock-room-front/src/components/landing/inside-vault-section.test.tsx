// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InsideVaultSection } from './inside-vault-section'

const button = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(button(name))
const card = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article')!)
const setField = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const search = (value: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } })

describe('Inside the vault', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    vi.spyOn(Storage.prototype, 'setItem')
    render(<InsideVaultSection />)
  })
  afterEach(() => {
    cleanup()
    expect(fetch).not.toHaveBeenCalled()
    expect(Storage.prototype.setItem).not.toHaveBeenCalled()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('filters examples, clears an empty result, sorts and changes layout', () => {
    expect(screen.getAllByRole('article')).toHaveLength(6)
    search(' wi-fi ')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Studio Wi-Fi')).toBeTruthy()
    search('no matches')
    click('Clear search')
    click('Newest first')
    expect(screen.getAllByRole('article')[0].textContent).toContain(
      'Private note',
    )
    click('List view')
    expect(button('List view').getAttribute('aria-pressed')).toBe('true')
    click('Reset demo')
    expect(button('Grid view').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByRole('article')[0].textContent).toContain('GitHub')
  })
  it('reveals a sample, copies it only on request and hides it after closing details', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const clipboard = vi
      .spyOn(window, 'navigator', 'get')
      .mockReturnValue(
        Object.assign(Object.create(navigator), { clipboard: { writeText } }),
      )
    expect(screen.queryByText('maple-river-42')).toBeNull()
    fireEvent.click(
      card('Studio Wi-Fi').getByRole('button', { name: 'Reveal content' }),
    )
    expect(screen.getByText('maple-river-42')).toBeTruthy()
    expect(writeText).not.toHaveBeenCalled()
    click('Open details for VT-205A')
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('maple-river-42')).toBeTruthy()
    click('Copy')
    expect(await dialog.findByText('Copied')).toBeTruthy()
    expect(writeText).toHaveBeenCalledWith('maple-river-42')
    click('Close')
    expect(screen.queryByText('maple-river-42')).toBeNull()
    clipboard.mockRestore()
  })
  it('edits, deletes and resets only local entries', () => {
    fireEvent.click(card('GitHub').getByRole('button', { name: 'Edit entry' }))
    setField('Entry title', 'Example project')
    click('Save changes')
    fireEvent.click(
      card('Example project').getByRole('button', { name: 'Delete entry' }),
    )
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete entry',
      }),
    )
    expect(screen.getAllByRole('article')).toHaveLength(5)
    click('Reset demo')
    expect(screen.getByText('GitHub')).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(6)
  })
  it('can create a temporary entry with the generator without saving preferences', () => {
    click('Generate a password')
    fireEvent.change(screen.getByRole('slider'), { target: { value: '24' } })
    const password = screen.getByLabelText('Generated password').textContent
    expect(password).toHaveLength(24)
    click('Use in demo')
    expect(screen.getByText(/Use fictional data only/)).toBeTruthy()
    expect(screen.getByLabelText<HTMLTextAreaElement>('Content').value).toBe(
      password,
    )
    setField('Entry title', 'Demo account')
    click('Add entry')
    expect(screen.getAllByRole('article')).toHaveLength(7)
    fireEvent.click(
      card('Demo account').getByRole('button', { name: 'Reveal content' }),
    )
    expect(screen.getByText(password)).toBeTruthy()
    click('Reset demo')
    expect(screen.queryByText('Demo account')).toBeNull()
  })
})
