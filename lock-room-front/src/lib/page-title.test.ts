import { describe, expect, it } from 'vitest'
import { APP_NAME, formatPageTitle } from './page-title'

describe('formatPageTitle', () => {
  it('returns the brand name when no page title is provided', () => {
    expect(formatPageTitle()).toBe(APP_NAME)
    expect(formatPageTitle('   ')).toBe(APP_NAME)
  })

  it('formats page titles with a consistent pipe separator and no em-dash', () => {
    const formatted = formatPageTitle('Sign in')
    expect(formatted).toBe('Sign in | Lock Room')
    expect(formatted).not.toContain('—')
  })
})
