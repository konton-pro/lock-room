import { describe, expect, it } from 'vitest'
import {
  ENTRY_TYPE_DEFAULT_ICON,
  convertEntryBodyType,
  createEmptyEntryBody,
  formatCardNumberDisplay,
  getLoginSite,
  getSafeExternalUrl,
  getVaultBodyCopyValue,
  getVaultBodyPreview,
  hasEntryBodyContent,
  parseImportedLogin,
  parseVaultBody,
  serializeVaultBody,
} from './vault-body'

describe('vault-body structured format & legacy compatibility', () => {
  it('round-trips login, note, card, and api_key entries inside the encrypted body', () => {
    const samples = [
      {
        type: 'login' as const,
        username: 'david@konton.dev',
        password: 'correct-horse-battery',
        url: 'https://github.com/login',
        notes: '2FA enabled',
      },
      {
        type: 'note' as const,
        content: 'Recovery codes:\nPINE-0462\nLAKE-9273',
        url: 'https://accounts.example.com/recovery',
      },
      {
        type: 'card' as const,
        cardholder: 'David Oliveira',
        number: '4242424242424242',
        expiry: '12/29',
        cvv: '731',
        url: 'https://bank.example.com',
        notes: 'Corporate virtual card',
      },
      {
        type: 'api_key' as const,
        key: 'sk_live_51demo_secret_token',
        prefix: 'Authorization: Bearer',
        endpoint: 'https://api.stripe.com',
        notes: 'Billing read/write',
      },
    ]

    for (const sample of samples) {
      const serialized = serializeVaultBody(sample)
      const parsed = parseVaultBody(serialized)
      expect(parsed.legacy).toBe(false)
      expect(parsed.entry).toEqual(sample)
      expect(hasEntryBodyContent(parsed.entry)).toBe(true)
    }
  })

  it('treats legacy plaintext and non-Lock-Room JSON entries losslessly as notes without server migration', () => {
    const legacyPlain = parseVaultBody('maple-river-42')
    expect(legacyPlain).toEqual({
      legacy: true,
      entry: { type: 'note', content: 'maple-river-42', url: '' },
    })

    const legacyMultiline = parseVaultBody(
      'URL: https://github.com\nUsername: octocat\nPassword: secret',
    )
    expect(legacyMultiline.legacy).toBe(true)
    expect(legacyMultiline.entry).toEqual({
      type: 'note',
      content: 'URL: https://github.com\nUsername: octocat\nPassword: secret',
      url: '',
    })

    const userJson = '{"api":"https://example.com","token":"abc"}'
    const parsedUserJson = parseVaultBody(userJson)
    expect(parsedUserJson).toEqual({
      legacy: true,
      entry: { type: 'note', content: userJson, url: '' },
    })

    const invalidEnvelope = '{"$lockRoom":"entry","v":99,"type":"login"}'
    expect(parseVaultBody(invalidEnvelope).legacy).toBe(true)

    const brokenJson = '{not-valid-json'
    expect(parseVaultBody(brokenJson)).toEqual({
      legacy: true,
      entry: { type: 'note', content: brokenJson, url: '' },
    })
  })

  it('extracts the primary secret for quick copy and card preview instead of raw JSON', () => {
    const loginRaw = serializeVaultBody({
      type: 'login',
      username: 'octocat',
      password: 'gh-secret-password',
      url: 'https://github.com',
      notes: '',
    })
    expect(getVaultBodyCopyValue(loginRaw)).toBe('gh-secret-password')
    expect(getVaultBodyPreview(loginRaw)).toBe('gh-secret-password')

    const cardRaw = serializeVaultBody({
      type: 'card',
      cardholder: 'David',
      number: '4242424242424242',
      expiry: '08/28',
      cvv: '123',
      url: 'https://bank.example.com',
      notes: '',
    })
    expect(getVaultBodyCopyValue(cardRaw)).toBe('4242424242424242')
    expect(getVaultBodyPreview(cardRaw)).toBe('4242 4242 4242 4242')
    expect(formatCardNumberDisplay('4242424242424242')).toBe(
      '4242 4242 4242 4242',
    )

    const apiKeyRaw = serializeVaultBody({
      type: 'api_key',
      key: 'sk_live_demo',
      prefix: 'pk_live_demo',
      endpoint: 'https://api.stripe.com',
      notes: '',
    })
    expect(getVaultBodyCopyValue(apiKeyRaw)).toBe('sk_live_demo')
    expect(getVaultBodyPreview(apiKeyRaw)).toBe('sk_live_demo')

    expect(getVaultBodyCopyValue('legacy-secret')).toBe('legacy-secret')
    expect(getVaultBodyPreview('legacy-secret')).toBe('legacy-secret')
  })

  it('converts between entry types without losing entered secrets and maps default icons', () => {
    expect(ENTRY_TYPE_DEFAULT_ICON).toEqual({
      login: 'auto',
      note: 'note',
      card: 'card',
      api_key: 'key',
    })

    const fromNote = convertEntryBodyType(
      {
        type: 'note',
        content: 'super-secret-123',
        url: 'https://app.example.com',
      },
      'login',
    )
    expect(fromNote).toEqual({
      type: 'login',
      username: '',
      password: 'super-secret-123',
      url: 'https://app.example.com',
      notes: '',
    })

    const toApiKey = convertEntryBodyType(
      {
        type: 'login',
        username: 'client-1',
        password: 'token-xyz',
        url: 'https://api.example.com',
        notes: 'prod',
      },
      'api_key',
    )
    expect(toApiKey).toEqual({
      type: 'api_key',
      key: 'token-xyz',
      prefix: 'client-1',
      endpoint: 'https://api.example.com',
      notes: 'prod',
    })

    expect(hasEntryBodyContent(createEmptyEntryBody('login'))).toBe(false)
    expect(hasEntryBodyContent(createEmptyEntryBody('card'))).toBe(false)
  })

  it('allows only safe http/https URLs for external links', () => {
    expect(getSafeExternalUrl('https://github.com/konton-pro')).toBe(
      'https://github.com/konton-pro',
    )
    expect(getSafeExternalUrl('github.com/login')).toBe(
      'https://github.com/login',
    )
    expect(getSafeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(getSafeExternalUrl('data:text/html,hi')).toBeNull()
    expect(getSafeExternalUrl('   ')).toBeNull()
  })

  it('recognizes logins that CSV imports saved as text', () => {
    const chrome =
      'URL: https://github.com/login\nUsername: octocat\nPassword: a: b\nNote: one\ntwo'
    expect(parseImportedLogin(chrome)).toEqual({
      type: 'login',
      username: 'octocat',
      password: 'a: b',
      url: 'https://github.com/login',
      notes: 'Note: one\ntwo',
    })
    expect(getLoginSite(chrome)).toBe('github.com')
    // Editing only the title rewrites the same text as a structured note.
    expect(
      getLoginSite(
        serializeVaultBody({ type: 'note', content: chrome, url: '' }),
      ),
    ).toBe('github.com')
    const bitwarden =
      'URL: androidapp://com.x,https://x.com\nPassword: pw\nTOTP: ABC\nNotes: n\nFields: f'
    expect(getLoginSite(bitwarden)).toBe('x.com')
    for (const other of [
      'URL: https://github.com',
      'URL: https://github.com\nmy own notes\nPassword: pw',
      'See URL: https://github.com\nPassword: pw',
      'Username: octocat\nPassword: pw',
    ]) {
      expect(parseImportedLogin(other)).toBeNull()
      expect(getLoginSite(other)).toBe('')
    }
  })

  it('reads the site of a login only, without path, port or credentials', () => {
    const login = (url: string) =>
      getLoginSite(
        serializeVaultBody({
          type: 'login',
          username: 'david',
          password: 'secret',
          url,
          notes: '',
        }),
      )
    expect(login('https://user:pw@Accounts.GitHub.com:8443/login?a=b')).toBe(
      'accounts.github.com',
    )
    expect(login('github.com/login')).toBe('github.com')
    expect(login('github.com:8443/login')).toBe('github.com')
    expect(login('caixa.gov.br?x=1')).toBe('caixa.gov.br')
    expect(login('http://localhost:3000')).toBe('localhost')
    expect(login('localhost:3000')).toBe('localhost')
    expect(login('192.168.0.1')).toBe('192.168.0.1')
    expect(login('nas.local:5001')).toBe('nas.local')
    expect(login('[::1]:8080/admin')).toBe('[::1]')
    expect(login('açaí.com.br')).toBe('xn--aa-4iaz.com.br')
    expect(login('javascript:alert(1)')).toBe('')
    expect(login('mailto:david@example.com')).toBe('')
    expect(login('david@example.com')).toBe('')
    expect(login('ftp://example.com')).toBe('')
    expect(login('my bank')).toBe('')
    expect(login('https://')).toBe('')
    expect(login('')).toBe('')
    expect(getLoginSite('plain legacy text https://github.com')).toBe('')
    expect(
      getLoginSite(
        serializeVaultBody({
          type: 'note',
          content: '',
          url: 'https://github.com',
        }),
      ),
    ).toBe('')
  })
})
