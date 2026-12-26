import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRandomKey, importRawKey } from './crypto/keys'
import { decryptVaultField, encryptVaultField } from './crypto/vault-crypto'
import { encryptHeader, parseHeader } from './vault-header'
import { exportVaultEntries, importVaultEntries } from './vault-transfer-client'
import { createVaultItem, getVaultItem, listVaultItems } from '@/services/vault'
import type { CreateVaultPayload, VaultItem } from '@/services/vault'

vi.mock('@/services/vault', () => ({
  listVaultItems: vi.fn(),
  getVaultItem: vi.fn(),
  createVaultItem: vi.fn(),
}))

const listVaultItemsMock = vi.mocked(listVaultItems)
const getVaultItemMock = vi.mocked(getVaultItem)
const createVaultItemMock = vi.mocked(createVaultItem)

describe('vault-transfer-client', () => {
  let key: CryptoKey

  beforeEach(async () => {
    vi.clearAllMocks()
    key = await importRawKey(generateRandomKey())
  })

  it('exports modern and legacy entries in batches with progress and records unreadable items', async () => {
    const modernHeader = await encryptHeader(
      { title: 'GitHub', icon: 'github', favorite: true, tags: ['Work'] },
      key,
    )
    const modernBody = await encryptVaultField('secret-github', key)

    const legacyHeader = await encryptVaultField('Legacy Bank', key)
    const legacyBody = await encryptVaultField('legacy-pin', key)

    const items: Record<string, VaultItem> = {
      'id-1': {
        cuid: 'id-1',
        ...modernHeader,
        encryptedBody: modernBody.ciphertext,
        clientIv: modernBody.iv,
        createdAt: '2026-06-01T00:00:00.000Z',
      },
      'id-2': {
        cuid: 'id-2',
        encryptedHeader: legacyHeader.ciphertext,
        encryptedBody: legacyBody.ciphertext,
        clientIv: legacyHeader.iv,
        createdAt: '2026-06-02T00:00:00.000Z',
      },
      'id-3': {
        cuid: 'id-3',
        encryptedHeader: 'corrupted-ciphertext',
        encryptedBody: 'corrupted-body',
        clientIv: modernBody.iv,
        clientHeaderIv: modernHeader.clientHeaderIv,
        createdAt: '2026-06-03T00:00:00.000Z',
      },
    }

    // Legacy entry shares IV between header and body.
    const sharedLegacyBody = await decryptVaultField(
      legacyHeader.ciphertext,
      legacyHeader.iv,
      key,
    )
    items['id-2'].encryptedBody = legacyHeader.ciphertext

    listVaultItemsMock.mockResolvedValue(Object.values(items))
    getVaultItemMock.mockImplementation(async (id) => items[id])

    const progressUpdates: Array<{ done: number; total: number }> = []
    const result = await exportVaultEntries(
      key,
      (p) => progressUpdates.push(p),
      2,
    )

    expect(progressUpdates).toEqual([
      { done: 0, total: 3 },
      { done: 2, total: 3 },
      { done: 3, total: 3 },
    ])
    expect(result.entries).toEqual([
      {
        title: 'GitHub',
        icon: 'github',
        favorite: true,
        tags: ['Work'],
        body: 'secret-github',
        createdAt: '2026-06-01T00:00:00.000Z',
      },
      {
        title: 'Legacy Bank',
        icon: 'auto',
        favorite: false,
        tags: [],
        body: sharedLegacyBody,
        createdAt: '2026-06-02T00:00:00.000Z',
      },
    ])
    expect(result.failed).toEqual([
      { cuid: 'id-3', reason: 'transfer.reason.decryptFailed' },
    ])
  })

  it('encrypts every imported entry client-side in batches, reports progress and tracks failures', async () => {
    const payloads: CreateVaultPayload[] = []
    createVaultItemMock.mockImplementation(async (payload) => {
      payloads.push(payload)
      if (payloads.length === 2) throw new Error('network error')
      return { cuid: `created-${payloads.length}` }
    })

    const progressUpdates: Array<{
      done: number
      total: number
      created: number
      failed: number
    }> = []

    const outcome = await importVaultEntries(
      [
        {
          row: 1,
          title: 'First Secret',
          icon: 'key',
          favorite: true,
          tags: ['Work'],
          body: 'alpha-123',
        },
        {
          row: 2,
          title: 'Flaky Secret',
          icon: 'auto',
          favorite: false,
          tags: [],
          body: 'beta-456',
        },
        {
          row: 3,
          title: 'Third Secret',
          icon: 'note',
          favorite: false,
          tags: ['Personal'],
          body: 'gamma-789',
        },
      ],
      key,
      (p) => progressUpdates.push(p),
      2,
    )

    expect(outcome.created).toBe(2)
    expect(outcome.failed).toEqual([
      {
        row: 2,
        label: 'Flaky Secret',
        reason: 'transfer.reason.saveFailed',
      },
    ])
    expect(progressUpdates).toEqual([
      { done: 0, total: 3, created: 0, failed: 0 },
      { done: 2, total: 3, created: 1, failed: 1 },
      { done: 3, total: 3, created: 2, failed: 1 },
    ])

    // Plaintext must never appear in any uploaded payload.
    const wire = JSON.stringify(payloads)
    for (const secret of [
      'First Secret',
      'alpha-123',
      'Work',
      'Third Secret',
      'gamma-789',
    ]) {
      expect(wire).not.toContain(secret)
    }

    // Distinct IVs across all headers and bodies.
    const ivs = payloads.flatMap((p) => [p.clientHeaderIv, p.clientIv])
    expect(new Set(ivs).size).toBe(ivs.length)

    // Verify round-trip decryption of the first uploaded entry.
    const firstHeader = parseHeader(
      await decryptVaultField(
        payloads[0].encryptedHeader,
        payloads[0].clientHeaderIv,
        key,
      ),
      false,
    )
    expect(firstHeader).toEqual({
      title: 'First Secret',
      icon: 'key',
      favorite: true,
      tags: ['Work'],
      site: '',
    })
    expect(
      await decryptVaultField(
        payloads[0].encryptedBody,
        payloads[0].clientIv,
        key,
      ),
    ).toBe('alpha-123')
  })
})
