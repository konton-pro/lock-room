// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GeneratorSection } from './generator-section'
import { InsideVaultSection } from './inside-vault-section'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Landing page generator', () => {
  it('generates locally without reading or changing saved preferences', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('fetch', vi.fn())
    const read = vi.spyOn(Storage.prototype, 'getItem')
    const save = vi.spyOn(Storage.prototype, 'setItem')
    render(<GeneratorSection />)
    const output = screen.getByLabelText('Generated password')
    fireEvent.change(screen.getByRole('slider'), { target: { value: '128' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /Symbols/ }))
    expect(output.textContent).toMatch(/^[A-Za-z0-9]{128}$/)
    expect(writeText).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(await screen.findByText('Copied')).toBeTruthy()
    expect(writeText).toHaveBeenCalledWith(output.textContent)
    expect(read).not.toHaveBeenCalledWith('lock-room:generator')
    expect(save).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps the demo generator separate from the landing tool', () => {
    render(
      <>
        <InsideVaultSection />
        <GeneratorSection />
      </>,
    )
    const tool = within(
      screen.getByRole('region', { name: 'Generate a password.' }),
    )
    fireEvent.click(tool.getByRole('button', { name: 'Increase length' }))
    const password = tool.getByLabelText('Generated password').textContent
    expect(password).toHaveLength(21)
    fireEvent.click(screen.getByRole('button', { name: 'Generate a password' }))
    const demo = within(screen.getByRole('dialog'))
    fireEvent.change(demo.getByRole('slider'), { target: { value: '32' } })
    expect(demo.getByLabelText('Generated password').textContent).toHaveLength(
      32,
    )
    expect(tool.getByLabelText('Generated password').textContent).toBe(password)
  })
})
