// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PasswordGenerator } from './password-generator'

afterEach(cleanup)

const open = () =>
  fireEvent.click(screen.getByRole('button', { name: /password generator/i }))

describe('PasswordGenerator', () => {
  it('stays collapsed until opened', () => {
    render(<PasswordGenerator onGenerate={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Generate' })).toBeNull()
    open()
    expect(screen.getByRole('button', { name: 'Generate' })).toBeTruthy()
  })

  it('generates a password with the chosen length and reports its strength', () => {
    const onGenerate = vi.fn()
    render(<PasswordGenerator onGenerate={onGenerate} />)
    open()

    fireEvent.change(screen.getByRole('slider'), { target: { value: '32' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))

    expect(onGenerate).toHaveBeenCalledTimes(1)
    expect(onGenerate.mock.calls[0][0]).toHaveLength(32)
    expect(screen.getByRole('status').textContent).toMatch(/^Strong · \d+ bits$/)
  })

  it('respects the selected character types and keeps at least one', () => {
    const onGenerate = vi.fn()
    render(<PasswordGenerator onGenerate={onGenerate} />)
    open()

    for (const name of ['A-Z', '!@#', 'a-z'])
      fireEvent.click(screen.getByRole('checkbox', { name }))

    expect(
      screen.getByRole<HTMLInputElement>('checkbox', { name: '0-9' }).disabled,
    ).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Generate' }))
    expect(onGenerate.mock.calls[0][0]).toMatch(/^[0-9]{20}$/)
  })
})
