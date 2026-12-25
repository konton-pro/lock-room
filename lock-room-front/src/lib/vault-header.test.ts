import { describe, expect, it } from 'vitest'
import { generateRandomKey, importRawKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import {
  encryptHeader,
  normalizeTags,
  parseHeader,
  resolveIcon,
} from './vault-header'

describe('vault header', () => {
  it('preserves legacy titles, including text resembling a new header', () => {
    const text = '{"v":1,"title":"example","icon":"mail"}'
    expect(parseHeader(text, true)).toEqual({
      title: text,
      icon: 'auto',
      favorite: false,
      tags: [],
    })
  })

  it('keeps the site encrypted and tells an empty one from a missing one', async () => {
    const key = await importRawKey(generateRandomKey())
    const roundTrip = async (site?: string) => {
      const { encryptedHeader, clientHeaderIv } = await encryptHeader(
        { title: 'GitHub', icon: 'github', site },
        key,
      )
      return parseHeader(
        await decryptVaultField(encryptedHeader, clientHeaderIv, key),
        false,
      )
    }
    expect((await roundTrip('github.com')).site).toBe('github.com')
    expect((await roundTrip('')).site).toBe('')
    expect(await roundTrip()).not.toHaveProperty('site')
    expect(
      parseHeader('{"v":2,"title":"Odd","icon":"auto","site":7}', false),
    ).not.toHaveProperty('site')
  })

  it('reads v1 headers with default favorite and empty tags for backward compatibility', () => {
    expect(
      parseHeader('{"v":1,"title":"Legacy v1","icon":"github"}', false),
    ).toEqual({
      title: 'Legacy v1',
      icon: 'github',
      favorite: false,
      tags: [],
    })
  })

  it('reads v2 headers with favorites and sanitized tags and rejects unknown versions', () => {
    expect(
      parseHeader(
        JSON.stringify({
          v: 2,
          title: 'Production API',
          icon: 'key',
          favorite: true,
          tags: ['  Work ', 'prod', 'WORK', '', 123, 'cloud  infra'],
        }),
        false,
      ),
    ).toEqual({
      title: 'Production API',
      icon: 'key',
      favorite: true,
      tags: ['Work', 'prod', 'cloud infra'],
    })

    expect(
      parseHeader(
        JSON.stringify({
          v: 2,
          title: 'Minimal v2',
          icon: 'auto',
          favorite: 'yes',
          tags: 'not-an-array',
        }),
        false,
      ),
    ).toEqual({
      title: 'Minimal v2',
      icon: 'auto',
      favorite: false,
      tags: [],
    })

    expect(() =>
      parseHeader('{"v":3,"title":"Future","icon":"auto"}', false),
    ).toThrow('Invalid vault header')
  })

  it('normalizes tags by trimming, collapsing spaces and deduplicating case-insensitively', () => {
    expect(
      normalizeTags(['  Finance ', 'work', 'FINANCE', '  ', 'Dev   Ops']),
    ).toEqual(['Finance', 'work', 'Dev Ops'])
  })

  it('resolves local icons with manual priority and safe fallbacks', () => {
    expect(resolveIcon({ title: 'GitHub work', icon: 'auto' })).toBe('github')
    expect(resolveIcon({ title: 'GitHub work', icon: 'wifi' })).toBe('wifi')
    expect(resolveIcon({ title: 'My notes', icon: 'auto' })).toBe('note')
    expect(resolveIcon({ title: 'somegithub', icon: 'auto' })).toBe('lock')
    expect(
      parseHeader('{"v":1,"title":"work","icon":"constructor"}', false).icon,
    ).toBe('auto')
  })

  it('round trips v2 headers (title, icon, favorite, tags) independently of the body', async () => {
    const master = generateRandomKey()
    const key = await importRawKey(master)
    const header = {
      title: 'E-mail ✦',
      icon: 'key',
      favorite: true,
      tags: ['Work', 'Critical'],
    } as const
    const first = await encryptHeader(header, key)
    const body = await encryptVaultField('  example  ', key)
    const second = await encryptHeader(
      { ...header, icon: 'mail', favorite: false, tags: ['Work'] },
      key,
    )
    expect(
      new Set([first.clientHeaderIv, second.clientHeaderIv, body.iv]).size,
    ).toBe(3)
    const text = await decryptVaultField(
      first.encryptedHeader,
      first.clientHeaderIv,
      key,
    )
    expect(JSON.parse(text)).toMatchObject({ v: 2 })
    expect(parseHeader(text, false)).toEqual({
      title: 'E-mail ✦',
      icon: 'key',
      favorite: true,
      tags: ['Work', 'Critical'],
    })
    expect(await decryptVaultField(body.ciphertext, body.iv, key)).toBe(
      '  example  ',
    )
  })
})
