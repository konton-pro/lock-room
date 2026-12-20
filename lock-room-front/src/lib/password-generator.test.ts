import { describe, expect, it } from 'vitest'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  clampPasswordLength,
  defaultPasswordOptions,
  estimateStrength,
  generatePassword,
  secureRandomInt,
} from './password-generator'
import type { PasswordOptions } from './password-generator'

const only = (type: keyof PasswordOptions): PasswordOptions => ({
  length: 24,
  lowercase: false,
  uppercase: false,
  numbers: false,
  symbols: false,
  [type]: true,
})

describe('generatePassword', () => {
  it('honours the length and includes every selected character type', () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword({ ...defaultPasswordOptions, length: 8 })
      expect(password).toHaveLength(8)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/[A-Z]/)
      expect(password).toMatch(/[0-9]/)
      expect(password).toMatch(/[^a-zA-Z0-9]/)
    }
  })

  it('uses only the selected character types', () => {
    expect(generatePassword(only('lowercase'))).toMatch(/^[a-z]{24}$/)
    expect(generatePassword(only('uppercase'))).toMatch(/^[A-Z]{24}$/)
    expect(generatePassword(only('numbers'))).toMatch(/^[0-9]{24}$/)
    expect(generatePassword(only('symbols'))).toMatch(/^[^a-zA-Z0-9]{24}$/)
  })

  it('clamps the length to the allowed range', () => {
    expect(generatePassword({ ...defaultPasswordOptions, length: 1 })).toHaveLength(
      MIN_PASSWORD_LENGTH,
    )
    expect(generatePassword({ ...defaultPasswordOptions, length: 999 })).toHaveLength(
      MAX_PASSWORD_LENGTH,
    )
    expect(clampPasswordLength(Number.NaN)).toBe(MIN_PASSWORD_LENGTH)
    expect(clampPasswordLength(20.6)).toBe(21)
  })

  it('refuses to generate without a character type', () => {
    expect(() =>
      generatePassword({ ...defaultPasswordOptions, lowercase: false, uppercase: false, numbers: false, symbols: false }),
    ).toThrow()
  })

  it('produces different passwords and spreads characters evenly', () => {
    const counts = new Map<string, number>()
    const seen = new Set<string>()
    for (let i = 0; i < 2000; i++) {
      const password = generatePassword(only('numbers'))
      seen.add(password)
      for (const char of password) counts.set(char, (counts.get(char) ?? 0) + 1)
    }
    expect(seen.size).toBe(2000)
    const total = 2000 * 24
    for (const char of '0123456789')
      expect(Math.abs((counts.get(char) ?? 0) / total - 0.1)).toBeLessThan(0.01)
  })

  it('draws from the injected random source', () => {
    expect(generatePassword(only('numbers'), () => 0)).toBe('0'.repeat(24))
  })
})

describe('secureRandomInt', () => {
  it('stays within bounds and rejects invalid ranges', () => {
    for (let i = 0; i < 1000; i++) {
      const value = secureRandomInt(7)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(7)
    }
    expect(secureRandomInt(1)).toBe(0)
    expect(() => secureRandomInt(0)).toThrow(RangeError)
    expect(() => secureRandomInt(1.5)).toThrow(RangeError)
  })
})

describe('estimateStrength', () => {
  it('grows with length and character variety', () => {
    expect(estimateStrength({ ...only('numbers'), length: 8 }).label).toBe('Weak')
    expect(estimateStrength({ ...only('lowercase'), length: 12 }).label).toBe('Fair')
    expect(estimateStrength({ ...defaultPasswordOptions, length: 12 }).label).toBe('Good')
    expect(estimateStrength(defaultPasswordOptions).label).toBe('Strong')
    expect(estimateStrength(defaultPasswordOptions).bits).toBeGreaterThan(100)
  })
})
