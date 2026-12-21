// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SecuritySection } from './security-section'

afterEach(cleanup)

describe('Security section', () => {
  it('changes only the protected fields when switching views', () => {
    render(<SecuritySection />)
    const example = within(screen.getByRole('figure'))
    const browser = example.getByRole('button', { name: 'Your browser' })
    const server = example.getByRole('button', { name: 'Our server' })
    const expectSharedData = () => {
      for (const value of ['alex@example.com', 'VT-205A', 'Jun 16, 2025'])
        expect(example.getByText(value)).toBeTruthy()
    }

    expect(server.getAttribute('aria-pressed')).toBe('true')
    expectSharedData()
    expect(example.getAllByText('Encrypted')).toHaveLength(2)
    expect(example.queryByText('Studio Wi-Fi')).toBeNull()
    expect(example.queryByText('maple-river-42')).toBeNull()

    fireEvent.click(browser)
    expect(browser.getAttribute('aria-pressed')).toBe('true')
    expectSharedData()
    expect(example.getByText('Studio Wi-Fi')).toBeTruthy()
    expect(example.getByText('maple-river-42')).toBeTruthy()
    expect(example.queryByText('Encrypted')).toBeNull()

    fireEvent.click(server)
    expect(browser.getAttribute('aria-pressed')).toBe('false')
    expect(example.queryByText('maple-river-42')).toBeNull()
  })
  it('keeps the legacy sign-in disclosure visible when specs are collapsed', () => {
    render(<SecuritySection />)
    const specs = screen.getByText('Vault specs').closest('details')
    expect(specs?.open).toBe(false)
    expect(
      screen.getByText(/Older accounts still send it/).closest('details'),
    ).toBeNull()
    fireEvent.click(screen.getByText('Vault specs'))
    expect(specs?.open).toBe(true)
    expect(specs?.textContent).toContain('AES-256-GCM')
    expect(specs?.textContent).toContain('HKDF-SHA256')
    expect(specs?.textContent).toContain('Legacy key derivation')
  })
})
