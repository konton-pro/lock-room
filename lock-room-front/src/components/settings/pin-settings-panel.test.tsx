// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PinSettingsPanel } from './pin-settings-panel'
import { generateRandomKey } from '@/lib/crypto/keys'
import { clearPinUnlockRecord, hasPinUnlockRecord } from '@/lib/pin-unlock'
import { vaultKeyStore } from '@/stores/vault-key-store'

const navigateMock = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}))

function createFakeIndexedDb() {
  const stores = new Map<string, Map<IDBValidKey, unknown>>()
  const makeRequest = <T,>(getResult: () => T) => {
    const req = {
      result: undefined as unknown as T,
      onsuccess: null as null | (() => void),
      onerror: null as null | (() => void),
    }
    queueMicrotask(() => {
      req.result = getResult()
      req.onsuccess?.()
    })
    return req as unknown as IDBRequest<T>
  }
  return {
    open: () => {
      const req = {
        result: null as unknown as IDBDatabase,
        onupgradeneeded: null as null | (() => void),
        onsuccess: null as null | (() => void),
        onerror: null as null | (() => void),
        onblocked: null as null | (() => void),
      }
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: (name: string) => stores.has(name) },
          createObjectStore: (name: string) => {
            if (!stores.has(name)) stores.set(name, new Map())
          },
          transaction: (name: string) => {
            const map = stores.get(name) ?? new Map<IDBValidKey, unknown>()
            stores.set(name, map)
            const tx = {
              oncomplete: null as null | (() => void),
              onerror: null as null | (() => void),
              onabort: null as null | (() => void),
              objectStore: () => ({
                get: (key: IDBValidKey) => {
                  const r = makeRequest(() => map.get(key) ?? null)
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
                put: (value: unknown, key: IDBValidKey) => {
                  const r = makeRequest(() => {
                    map.set(key, value)
                    return key
                  })
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
                delete: (key: IDBValidKey) => {
                  const r = makeRequest(() => {
                    map.delete(key)
                    return undefined
                  })
                  queueMicrotask(() => tx.oncomplete?.())
                  return r
                },
              }),
            }
            return tx as unknown as IDBTransaction
          },
          close: () => undefined,
        } as unknown as IDBDatabase
        req.result = db
        req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req as unknown as IDBOpenDBRequest
    },
  } as unknown as IDBFactory
}

describe('PinSettingsPanel', () => {
  beforeEach(async () => {
    navigateMock.mockReset()
    vi.stubGlobal('indexedDB', createFakeIndexedDb())
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })
  })

  afterEach(async () => {
    cleanup()
    await clearPinUnlockRecord()
    vaultKeyStore.clearKey()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('enables, updates and removes quick PIN unlock from security settings', async () => {
    render(<PinSettingsPanel />)

    expect(screen.getByText('Disabled')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Set up PIN' }))

    fireEvent.change(screen.getByLabelText('New PIN'), {
      target: { value: '1234' },
    })
    fireEvent.change(screen.getByLabelText('Confirm PIN'), {
      target: { value: '1234' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enable PIN' }))

    expect(await screen.findByText(/Quick PIN unlock enabled/i)).toBeTruthy()
    expect(screen.getByText('Enabled')).toBeTruthy()
    expect(await hasPinUnlockRecord()).toBe(true)

    // Change PIN
    fireEvent.click(screen.getByRole('button', { name: 'Change PIN' }))
    fireEvent.change(screen.getByLabelText('Current PIN'), {
      target: { value: '1234' },
    })
    fireEvent.change(screen.getByLabelText('New PIN'), {
      target: { value: '567890' },
    })
    fireEvent.change(screen.getByLabelText('Confirm new PIN'), {
      target: { value: '567890' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Update PIN' }))

    expect(await screen.findByText('PIN updated.')).toBeTruthy()

    // Remove PIN
    fireEvent.click(screen.getByRole('button', { name: /Remove PIN/i }))
    expect(await screen.findByText('Quick PIN unlock removed.')).toBeTruthy()
    expect(screen.getByText('Disabled')).toBeTruthy()
    expect(await hasPinUnlockRecord()).toBe(false)
  })

  it('shows the PIN as off once a password change removes it', async () => {
    await vaultKeyStore.enablePin('1234')
    render(<PinSettingsPanel />)
    expect(await screen.findByText('Enabled')).toBeTruthy()

    act(() => vaultKeyStore.notifyRotation('v-2'))
    expect(screen.getByText('Disabled')).toBeTruthy()
  })
})
