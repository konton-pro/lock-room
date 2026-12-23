// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { UnlockForm } from './unlock-form'
import { generateRandomKey } from '@/lib/crypto/keys'
import {
  PIN_MAX_ATTEMPTS,
  clearPinUnlockRecord,
  hasPinUnlockRecord,
} from '@/lib/pin-unlock'
import { authStore } from '@/stores/auth-store'
import { vaultKeyStore } from '@/stores/vault-key-store'

const navigateMock = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

vi.mock('@/components/landing/vault-art', () => ({
  VaultArt: () => null,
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

describe('UnlockForm (PIN unlock flow)', () => {
  beforeEach(async () => {
    navigateMock.mockReset()
    vi.stubGlobal('indexedDB', createFakeIndexedDb())
    await vaultKeyStore.unlock(generateRandomKey(), {
      version: 'v-1',
      accountId: 'acc-1',
      authVersion: 2,
      name: 'David',
    })
    await vaultKeyStore.enablePin('2468')
    vaultKeyStore.clearKey({ keepPin: true })
  })

  afterEach(async () => {
    cleanup()
    await clearPinUnlockRecord()
    vaultKeyStore.clearKey()
    authStore.clearSessionState()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('unlocks the vault with the right PIN and navigates to /dashboard', async () => {
    render(<UnlockForm />)
    expect(await screen.findByText('David')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Quick PIN'), {
      target: { value: '2468' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Unlock vault/i }))

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/dashboard',
        replace: true,
      }),
    )
    expect(vaultKeyStore.getKey()).not.toBeNull()
  })

  it('tracks failed attempts and clears local PIN + redirects to /login after 5 failures', async () => {
    render(<UnlockForm />)
    await screen.findByText('David')

    const input = screen.getByLabelText<HTMLInputElement>('Quick PIN')
    const submit = screen.getByRole('button', { name: /Unlock vault/i })

    for (let attempt = 1; attempt < PIN_MAX_ATTEMPTS; attempt++) {
      fireEvent.change(input, { target: { value: '1111' } })
      fireEvent.click(submit)
      const remaining = PIN_MAX_ATTEMPTS - attempt
      expect(
        await screen.findByText(new RegExp(`${remaining} attempt`, 'i')),
      ).toBeTruthy()
      expect(input.value).toBe('')
    }

    fireEvent.change(input, { target: { value: '1111' } })
    fireEvent.click(submit)

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/login',
        replace: true,
      }),
    )
    expect(await hasPinUnlockRecord()).toBe(false)
    expect(vaultKeyStore.getKey()).toBeNull()
  })

  it('allows switching to master password sign-in and clears the local PIN', async () => {
    render(<UnlockForm />)
    await screen.findByText('David')

    fireEvent.click(
      screen.getByRole('button', { name: /Use master password/i }),
    )

    expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true })
    await waitFor(async () => expect(await hasPinUnlockRecord()).toBe(false))
  })

  it('supports entering and clearing digits via the on-screen keypad', async () => {
    render(<UnlockForm />)
    await screen.findByText('David')

    fireEvent.click(screen.getByRole('button', { name: '2' }))
    fireEvent.click(screen.getByRole('button', { name: '4' }))
    fireEvent.click(screen.getByRole('button', { name: '9' }))
    fireEvent.click(screen.getByRole('button', { name: 'Backspace' }))
    fireEvent.click(screen.getByRole('button', { name: '6' }))
    fireEvent.click(screen.getByRole('button', { name: '8' }))

    const input = screen.getByLabelText<HTMLInputElement>('Quick PIN')
    expect(input.value).toBe('2468')

    fireEvent.click(screen.getByRole('button', { name: /Unlock vault/i }))
    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/dashboard',
        replace: true,
      }),
    )
  })
})
