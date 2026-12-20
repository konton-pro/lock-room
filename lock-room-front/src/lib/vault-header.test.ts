import { describe, expect, it } from 'vitest'
import { generateRandomKey, importRawKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import { encryptHeader, parseHeader, resolveIcon } from './vault-header'

describe('vault header', () => {
  it('preserves legacy titles, including text resembling a new header', () => {
    const text = '{"v":1,"title":"example","icon":"mail"}'
    expect(parseHeader(text, true)).toEqual({ title: text, icon: 'auto' })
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
  it('round trips the icon with the title independently of the body', async () => {
    const master = generateRandomKey()
    const key = await importRawKey(master)
    const header = { title: 'E-mail ✦', icon: 'key' } as const
    const first = await encryptHeader(header, key)
    const body = await encryptVaultField('  example  ', key)
    const second = await encryptHeader({ ...header, icon: 'mail' }, key)
    expect(
      new Set([first.clientHeaderIv, second.clientHeaderIv, body.iv]).size,
    ).toBe(3)
    const text = await decryptVaultField(
      first.encryptedHeader,
      first.clientHeaderIv,
      master,
    )
    expect(parseHeader(text, false)).toEqual(header)
    expect(await decryptVaultField(body.ciphertext, body.iv, master)).toBe(
      '  example  ',
    )
  })
})
