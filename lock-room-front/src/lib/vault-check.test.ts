import { describe, expect, it } from 'vitest'
import { generateRandomKey, importRawKey } from '@/lib/crypto/keys'
import { encryptVaultField } from '@/lib/crypto/vault-crypto'
import { encryptHeader } from '@/lib/vault-header'
import { checkVaultHeaders } from '@/lib/vault-check'

const modern = async (title: string, key: CryptoKey) => {
  const header = await encryptHeader({ title, icon: 'auto' }, key)
  const body = await encryptVaultField('secret', key)
  return { ...header, clientIv: body.iv }
}

const legacy = async (title: string, key: CryptoKey) => {
  const header = await encryptVaultField(title, key)
  return { encryptedHeader: header.ciphertext, clientIv: header.iv }
}

describe('checkVaultHeaders', () => {
  it('accepts an empty vault', async () => {
    const key = await importRawKey(generateRandomKey())
    expect(await checkVaultHeaders([], key)).toBe(0)
  })

  it('opens large vaults with modern, legacy and Unicode titles, reporting progress', async () => {
    const key = await importRawKey(generateRandomKey())
    const titles = ['GitHub', '{"v":1}', 'Café ☕ 日本語 🔐', 'Ünïcödé — ✓']
    const entries = await Promise.all(
      Array.from({ length: 300 }, (_, index) =>
        (index % 2 ? legacy : modern)(titles[index % titles.length], key),
      ),
    )
    const progress: number[] = []
    expect(
      await checkVaultHeaders(entries, key, (done) => progress.push(done)),
    ).toBe(300)
    expect(progress.at(0)).toBe(0)
    expect(progress.at(-1)).toBe(300)
    expect(progress.length).toBeGreaterThan(2)
  })

  it('rejects a different key and a damaged entry', async () => {
    const key = await importRawKey(generateRandomKey())
    const entries = [await modern('One', key), await legacy('Two', key)]
    const other = await importRawKey(generateRandomKey())
    expect(await checkVaultHeaders(entries, other)).toBeNull()
    const damaged = [
      entries[0],
      { ...entries[1], encryptedHeader: entries[0].encryptedHeader },
    ]
    expect(await checkVaultHeaders(damaged, key)).toBeNull()
  })

  it('rejects a modern entry whose header is not a valid header document', async () => {
    const key = await importRawKey(generateRandomKey())
    const raw = await encryptVaultField('not json', key)
    const entry = {
      encryptedHeader: raw.ciphertext,
      clientHeaderIv: raw.iv,
      clientIv: raw.iv,
    }
    expect(await checkVaultHeaders([entry], key)).toBeNull()
  })
})
