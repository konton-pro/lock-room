import { describe, expect, it } from 'vitest'
import { parsePasswordOptions } from './generator-preferences'
import { defaultPasswordOptions } from './password-generator'

describe('parsePasswordOptions', () => {
  it('falls back to the defaults for missing or invalid data', () => {
    for (const raw of [null, '', 'not json', '42', '"text"', '[]'])
      expect(parsePasswordOptions(raw)).toEqual(defaultPasswordOptions)
  })

  it('restores saved settings and clamps the length', () => {
    const saved = JSON.stringify({
      length: 999,
      lowercase: true,
      uppercase: false,
      numbers: true,
      symbols: false,
    })
    expect(parsePasswordOptions(saved)).toEqual({
      length: 128,
      lowercase: true,
      uppercase: false,
      numbers: true,
      symbols: false,
    })
  })

  it('ignores wrongly typed fields and never ends with no character type', () => {
    expect(
      parsePasswordOptions(
        JSON.stringify({ length: 'x', lowercase: 'yes', symbols: false }),
      ),
    ).toEqual({ ...defaultPasswordOptions, symbols: false })
    expect(
      parsePasswordOptions(
        JSON.stringify({
          lowercase: false,
          uppercase: false,
          numbers: false,
          symbols: false,
        }),
      ),
    ).toEqual(defaultPasswordOptions)
  })
})
