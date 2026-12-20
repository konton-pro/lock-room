// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PasswordGenerator } from './password-generator'

afterEach(cleanup)

describe('PasswordGenerator (inline)', () => {
  it('stays collapsed, previews the password and applies it only on request', () => {
    const onGenerate = vi.fn()
    render(<PasswordGenerator onGenerate={onGenerate} />)

    expect(screen.queryByLabelText('Generated password')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /password generator/i }))
    const preview = screen.getByLabelText('Generated password').textContent
    expect(onGenerate).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Use password' }))

    expect(onGenerate).toHaveBeenCalledWith(preview)
    expect(screen.queryByLabelText('Generated password')).toBeNull()
  })
})
