import { describe, expect, it } from 'vitest'
import {
  createExportFilename,
  parseImportFile,
  serializeVaultExport,
} from './vault-transfer'

const BITWARDEN_SAMPLE = [
  'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp',
  'Work/Cloud,1,login,GitHub,"Primary account, ""prod""",,0,https://github.com,octocat,gh-pass-123,JBSWY3DPEHPK3PXP',
  'Personal,0,note,Wi-Fi Router,"SSID: Studio\nPass: maple-42",,,,,',
  ',0,login,,Missing name row,,,https://example.com,user,pass,',
  'Work,0,login,Empty Entry,,,,,,',
].join('\r\n')

const CHROME_SAMPLE = [
  '\uFEFFname,url,username,password,note',
  'Stripe,https://dashboard.stripe.com/login,dev@example.com,sk_live_demo,"Billing, EU"',
  ',https://www.figma.com/login,designer@example.com,figma-pass-99,',
  ',,orphan@example.com,pass123,',
  'BrokenRow,https://only-url.example,,,',
].join('\n')

describe('vault export & import formats', () => {
  it('round-trips Lock Room JSON exports and isolates invalid entries', () => {
    const json = serializeVaultExport(
      [
        {
          title: 'Production DB',
          icon: 'terminal',
          favorite: true,
          tags: ['Work', 'Infra'],
          body: 'postgres://user:secret@host/db',
          createdAt: '2026-06-10T00:00:00.000Z',
        },
      ],
      new Date('2026-06-20T12:00:00.000Z'),
    )
    expect(createExportFilename(new Date('2026-06-20T12:00:00.000Z'))).toBe(
      'lock-room-export-2026-06-20.json',
    )

    const roundTrip = parseImportFile(json, 'backup.json')
    expect(roundTrip.format).toBe('lock-room-json')
    expect(roundTrip.invalid).toEqual([])
    expect(roundTrip.valid).toEqual([
      {
        row: 1,
        title: 'Production DB',
        icon: 'terminal',
        favorite: true,
        tags: ['Work', 'Infra'],
        body: 'postgres://user:secret@host/db',
      },
    ])

    const mixed = parseImportFile(
      JSON.stringify({
        version: 1,
        entries: [
          { title: 'Valid', icon: 'unknown', favorite: false, body: 'secret' },
          { title: '   ', body: 'no-title' },
          { title: 'No body', body: '   ' },
          'not-an-object',
        ],
      }),
      'lock-room.json',
    )
    expect(mixed.valid).toEqual([
      {
        row: 1,
        title: 'Valid',
        icon: 'auto',
        favorite: false,
        tags: [],
        body: 'secret',
      },
    ])
    expect(mixed.invalid).toHaveLength(3)
    expect(mixed.invalid.map((row) => row.row)).toEqual([2, 3, 4])
  })

  it('parses Bitwarden CSV exports including folders, favorites, multiline notes and invalid rows', () => {
    const result = parseImportFile(BITWARDEN_SAMPLE, 'bitwarden_export.csv')
    expect(result.format).toBe('bitwarden-csv')
    expect(result.valid).toEqual([
      {
        row: 2,
        title: 'GitHub',
        icon: 'auto',
        favorite: true,
        tags: ['Work', 'Cloud'],
        body: [
          'URL: https://github.com',
          'Username: octocat',
          'Password: gh-pass-123',
          'TOTP: JBSWY3DPEHPK3PXP',
          'Notes: Primary account, "prod"',
        ].join('\n'),
      },
      {
        row: 3,
        title: 'Wi-Fi Router',
        icon: 'note',
        favorite: false,
        tags: ['Personal'],
        body: 'SSID: Studio\nPass: maple-42',
      },
    ])
    expect(result.invalid).toEqual([
      { row: 4, label: null, reason: 'transfer.reason.missingName' },
      {
        row: 5,
        label: 'Empty Entry',
        reason: 'transfer.reason.missingSecret',
      },
    ])
  })

  it('parses Chrome CSV exports with BOM, hostname title fallback and invalid rows', () => {
    const result = parseImportFile(CHROME_SAMPLE, 'Chrome Passwords.csv')
    expect(result.format).toBe('chrome-csv')
    expect(result.valid).toEqual([
      {
        row: 2,
        title: 'Stripe',
        icon: 'auto',
        favorite: false,
        tags: [],
        body: [
          'URL: https://dashboard.stripe.com/login',
          'Username: dev@example.com',
          'Password: sk_live_demo',
          'Note: Billing, EU',
        ].join('\n'),
      },
      {
        row: 3,
        title: 'figma.com',
        icon: 'auto',
        favorite: false,
        tags: [],
        body: [
          'URL: https://www.figma.com/login',
          'Username: designer@example.com',
          'Password: figma-pass-99',
        ].join('\n'),
      },
    ])
    expect(result.invalid).toEqual([
      { row: 4, label: null, reason: 'transfer.reason.missingNameAndUrl' },
      {
        row: 5,
        label: 'BrokenRow',
        reason: 'transfer.reason.missingCredentials',
      },
    ])
  })

  it('rejects empty, malformed or unsupported files clearly', () => {
    expect(() => parseImportFile('   ')).toThrow('transfer.error.emptyFile')
    expect(() => parseImportFile('{broken', 'backup.json')).toThrow(
      'transfer.error.invalidJson',
    )
    expect(() => parseImportFile('a,b,c\n1,2,3', 'other.csv')).toThrow(
      'transfer.error.unsupportedFormat',
    )
    expect(() =>
      parseImportFile('name,url,username,password\n"unclosed'),
    ).toThrow('transfer.error.malformedCsv')
  })
})
