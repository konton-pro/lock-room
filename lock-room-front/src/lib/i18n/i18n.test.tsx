// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageToggle } from '@/components/ui/language-toggle'
import { en } from './en'
import { ptBR } from './pt-BR'
import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  getLocale,
  resetLocale,
  setLocale,
  subscribeLocale,
  translate,
  translatePlural,
  useI18n,
} from './index'
import { resolveRequestLocale } from './request-locale'

afterEach(() => {
  cleanup()
  resetLocale()
  document.documentElement.lang = 'en'
})

function extractPlaceholders(value: string): string[] {
  return Array.from(value.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort()
}

function SampleConsumer() {
  const { locale, t } = useI18n()
  return (
    <div>
      <LanguageToggle />
      <p data-testid="locale">{locale}</p>
      <p data-testid="heading">{t('landing.hero.label')}</p>
    </div>
  )
}

describe('i18n core', () => {
  it('detects Portuguese browser locales and falls back to English', () => {
    expect(detectBrowserLocale(['pt-BR'])).toBe('pt-BR')
    expect(detectBrowserLocale(['pt'])).toBe('pt-BR')
    expect(detectBrowserLocale(['pt-PT', 'en-US'])).toBe('pt-BR')
    expect(detectBrowserLocale(['fr-FR', 'pt-BR'])).toBe('pt-BR')
    expect(detectBrowserLocale(['en-US', 'pt-BR'])).toBe('en')
    expect(detectBrowserLocale(['es-ES'])).toBe('en')
    expect(detectBrowserLocale([])).toBe(DEFAULT_LOCALE)
  })

  it('switches locale, updates document lang, notifies listeners, and interpolates params', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeLocale(listener)

    setLocale('pt-BR')
    expect(getLocale()).toBe('pt-BR')
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(
      translate('detail.copiedBanner', { label: 'Senha', seconds: 30 }),
    ).toBe('Copiado: Senha · limpa em 30s')

    setLocale('en')
    expect(getLocale()).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(listener).toHaveBeenCalledTimes(2)
    expect(
      translate('detail.copiedBanner', { label: 'Password', seconds: 30 }),
    ).toBe('Copied Password · clears in 30s')

    unsubscribe()
  })

  it('keeps 100% key and placeholder parity between en and pt-BR dictionaries', () => {
    const enKeys = Object.keys(en).sort()
    const ptKeys = Object.keys(ptBR).sort()
    expect(ptKeys).toEqual(enKeys)

    for (const key of enKeys as Array<keyof typeof en>) {
      expect(en[key].trim().length, `empty en key: ${key}`).toBeGreaterThan(0)
      expect(
        ptBR[key].trim().length,
        `empty pt-BR key: ${key}`,
      ).toBeGreaterThan(0)
      expect(
        extractPlaceholders(ptBR[key]),
        `placeholder mismatch for key: ${key}`,
      ).toEqual(extractPlaceholders(en[key]))
    }
  })

  it('agrees the whole phrase with singular and plural counts', () => {
    const phrase = (count: number) =>
      translatePlural('dashboard.encryptedCount', count, undefined, 'pt-BR')
    expect(phrase(0)).toBe('0 entradas criptografadas')
    expect(phrase(1)).toBe('1 entrada criptografada')
    expect(phrase(2)).toBe('2 entradas criptografadas')
    expect(
      translatePlural('transfer.importWillSkip', 1, undefined, 'pt-BR'),
    ).toBe('1 linha inválida será ignorada')
  })

  it('resolves the request locale from the cookie before Accept-Language', () => {
    expect(resolveRequestLocale()).toBe('en')
    expect(resolveRequestLocale('', 'pt-BR,pt;q=0.9,en;q=0.8')).toBe('pt-BR')
    expect(resolveRequestLocale('', 'pt;q=0.5,en-US;q=0.9')).toBe('en')
    expect(resolveRequestLocale('', 'pt;q=0,fr')).toBe('en')
    expect(resolveRequestLocale('a=1; lock-room-locale=en', 'pt-BR')).toBe('en')
    expect(resolveRequestLocale('lock-room-locale=xx', 'pt-BR')).toBe('pt-BR')
  })

  it('persists the chosen locale in a cookie for server rendering', () => {
    setLocale('pt-BR')
    expect(resolveRequestLocale(document.cookie)).toBe('pt-BR')
    resetLocale()
    expect(document.cookie).not.toContain('lock-room-locale')
  })

  it('switches live UI text between English and Portuguese via LanguageToggle', () => {
    render(<SampleConsumer />)
    expect(screen.getByTestId('locale').textContent).toBe('en')
    expect(screen.getByTestId('heading').textContent).toBe(
      'Zero-knowledge password vault',
    )

    const ptBtn = screen.getByRole('button', {
      name: 'Mudar idioma para Português (Brasil)',
    })
    fireEvent.click(ptBtn)

    expect(screen.getByTestId('locale').textContent).toBe('pt-BR')
    expect(screen.getByTestId('heading').textContent).toBe(
      'Cofre de senhas zero-knowledge',
    )
    expect(ptBtn.getAttribute('aria-pressed')).toBe('true')

    const enBtn = screen.getByRole('button', {
      name: 'Switch language to English',
    })
    fireEvent.click(enBtn)

    expect(screen.getByTestId('locale').textContent).toBe('en')
    expect(screen.getByTestId('heading').textContent).toBe(
      'Zero-knowledge password vault',
    )
    expect(enBtn.getAttribute('aria-pressed')).toBe('true')
  })
})
