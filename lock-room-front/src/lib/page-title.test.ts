import { describe, expect, it } from 'vitest'
import { APP_NAME, formatPageTitle, getRouteTitle } from './page-title'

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

  it('translates route titles and falls back to the brand name', () => {
    expect(getRouteTitle('/login', 'en')).toBe('Sign in | Lock Room')
    expect(getRouteTitle('/login', 'pt-BR')).toBe('Entrar | Lock Room')
    expect(getRouteTitle('/', 'pt-BR')).toBe(
      'Lock Room | Cofre de Senhas Zero-Knowledge',
    )
    expect(getRouteTitle('__root__', 'pt-BR')).toBe(APP_NAME)
    expect(getRouteTitle(undefined, 'pt-BR')).toBe(APP_NAME)
  })
})
