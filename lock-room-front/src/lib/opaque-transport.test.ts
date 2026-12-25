import * as opaque from '@serenity-kit/opaque'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { registerWithOpaque } from '@/lib/opaque-register'
import { signInWithOpaque } from '@/lib/opaque-sign-in'
import { confirmPassword, reauthenticate } from '@/lib/opaque-reauth'
import { resetWithRecoveryKey } from '@/lib/opaque-recovery'
import { vaultKeyStore } from '@/stores/vault-key-store'
import type * as Keys from '@/lib/crypto/keys'

const generatedKeys = vi.hoisted((): string[] => [])

vi.mock('@/lib/crypto/keys', async (importOriginal) => {
  const actual = await importOriginal<typeof Keys>()
  return {
    ...actual,
    generateRandomKey: () => {
      const key = actual.generateRandomKey()
      generatedKeys.push(key)
      return key
    },
  }
})

type Account = {
  accountId: string
  name: string
  record: string
  wrappedVaultKey: string
  wrappedVaultKeyIv: string
}

const captured: Array<{ url: string; headers: string; body: string }> = []
const accounts = new Map<string, Account>()
const flows = new Map<string, { email: string; state?: string }>()
let serverSetup = ''
let flowCount = 0
let twoFactorCode: string | null = null

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const openFlow = (email: string, state?: string) => {
  const flowId = `flow-${++flowCount}`
  flows.set(flowId, { email, state })
  return flowId
}

const startLoginFor = (email: string, startLoginRequest: string) => {
  const account = accounts.get(email)!
  const { loginResponse, serverLoginState } = opaque.server.startLogin({
    serverSetup,
    userIdentifier: account.accountId,
    registrationRecord: account.record,
    startLoginRequest,
  })
  return { flowId: openFlow(email, serverLoginState), loginResponse }
}

const finishLoginFor = (flowId: string, finishLoginRequest: string) => {
  const flow = flows.get(flowId)!
  flows.delete(flowId)
  opaque.server.finishLogin({
    serverLoginState: flow.state!,
    finishLoginRequest,
  })
  return accounts.get(flow.email)!
}

const registrationFor = (email: string, registrationRequest: string) => {
  const accountId = accounts.get(email)?.accountId ?? `acct-${email}`
  const { registrationResponse } = opaque.server.createRegistrationResponse({
    serverSetup,
    userIdentifier: accountId,
    registrationRequest,
  })
  return { flowId: openFlow(email), accountId, registrationResponse }
}

const storeCredential = (flowId: string, body: Record<string, string>) => {
  const { email } = flows.get(flowId)!
  flows.delete(flowId)
  const current = accounts.get(email)
  accounts.set(email, {
    accountId: current?.accountId ?? `acct-${email}`,
    name: 'name' in body ? body.name : (current?.name ?? ''),
    record: body.registrationRecord,
    wrappedVaultKey: body.wrappedVaultKey,
    wrappedVaultKeyIv: body.wrappedVaultKeyIv,
  })
}

const sessionFor = (account: Account) => ({
  accountId: account.accountId,
  name: account.name,
  vaultVersion: null,
  wrappedVaultKey: account.wrappedVaultKey,
  wrappedVaultKeyIv: account.wrappedVaultKeyIv,
})

const signedInEmail = () => [...accounts.keys()][0]

const routes: Partial<
  Record<string, (body: Record<string, string>) => Response | Promise<Response>>
> = {
  'v2/auth/register/start': (body) =>
    json(registrationFor(body.email, body.registrationRequest)),
  'v2/auth/register/finish': (body) => {
    storeCredential(body.flowId, body)
    return json({ id: 'user', email: 'hidden' }, 201)
  },
  'v2/auth/login/start': (body) =>
    json({
      legacy: false,
      ...startLoginFor(body.email, body.startLoginRequest),
    }),
  'v2/auth/login/finish': (body) => {
    const account = finishLoginFor(body.flowId, body.finishLoginRequest)
    return json(
      twoFactorCode
        ? { twoFactorRequired: true, flowId: openFlow(signedInEmail()) }
        : sessionFor(account),
    )
  },
  'v2/auth/login/two-factor': (body) =>
    body.code === twoFactorCode
      ? json({
          ...sessionFor(accounts.get(flows.get(body.flowId)!.email)!),
          failedCodes: 6,
        })
      : json({ message: 'Invalid verification code' }, 403),
  'v2/auth/reauth/start': (body) =>
    json(startLoginFor(signedInEmail(), body.startLoginRequest)),
  'v2/auth/reauth/finish': (body) => {
    const account = finishLoginFor(body.flowId, body.finishLoginRequest)
    if (!body.registrationRequest) return json({ reauthId: 'reauth-1' })
    const { registrationResponse } = opaque.server.createRegistrationResponse({
      serverSetup,
      userIdentifier: account.accountId,
      registrationRequest: body.registrationRequest,
    })
    return json({ reauthId: 'reauth-1', registrationResponse })
  },
  'v2/recovery/reset/start': (body) =>
    json(registrationFor(body.email, body.registrationRequest)),
  'v2/recovery/reset/finish': (body) => {
    storeCredential(body.flowId, body)
    return new Response(null, { status: 204 })
  },
}

const fakeServer = async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(input, init)
  const body = await request.text()
  const path = new URL(request.url).pathname.replace(/^\//, '')
  captured.push({
    url: request.url,
    headers: JSON.stringify([...request.headers.entries()]),
    body,
  })
  const handler = routes[path]
  if (!handler) return new Response('not found', { status: 404 })
  return Promise.resolve()
    .then(() => handler(JSON.parse(body || '{}')))
    .catch(() => new Response('denied', { status: 401 }))
}

const encodings = (secret: string) => {
  const bytes = new TextEncoder().encode(secret)
  const base64 = btoa(String.fromCharCode(...bytes))
  return [
    secret,
    base64,
    base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join(''),
  ]
}

describe('OPAQUE v2 traffic', () => {
  beforeAll(async () => {
    await opaque.ready
    serverSetup = opaque.server.createSetup()
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => storage.get(name) ?? null,
      setItem: (name: string, value: string) => storage.set(name, value),
      removeItem: (name: string) => storage.delete(name),
    })
    vi.stubGlobal('fetch', fakeServer)
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('never sends passwords, the vault key, export keys or the recovery key', async () => {
    const email = 'synthetic@example.test'
    const password = 'Synthetic-Pässword-1'
    const changed = 'Changed-Pässword-2'
    const recovered = 'Recovered-Pässword-3'

    const recoveryKey = await registerWithOpaque('Ada', email, password)
    const vaultKeyHex = generatedKeys[0]
    expect(await signInWithOpaque(email, password)).toEqual({ legacy: false })
    expect(vaultKeyStore.getKey()).not.toBeNull()
    const reauth = await reauthenticate(password, changed)
    await resetWithRecoveryKey({
      email,
      recoveryKey,
      vaultKeyHex,
      vaultVersion: null,
      newPassword: recovered,
    })
    expect(await signInWithOpaque(email, recovered)).toEqual({ legacy: false })

    const paths = captured.map(({ url }) => new URL(url).pathname)
    expect(paths.every((path) => path.startsWith('/v2/'))).toBe(true)
    expect(paths).toHaveLength(10)
    const secrets = [
      password,
      changed,
      recovered,
      vaultKeyHex,
      recoveryKey,
      reauth.exportKey,
      reauth.newExportKey,
    ].flatMap(encodings)
    for (const request of captured)
      for (const secret of secrets) {
        expect(request.body).not.toContain(secret)
        expect(request.url).not.toContain(secret)
        expect(request.headers).not.toContain(secret)
      }
    for (const request of captured)
      expect(Object.keys(JSON.parse(request.body || '{}'))).not.toEqual(
        expect.arrayContaining(['password']),
      )
  }, 120_000)

  it('keeps the vault locked until the two-factor code is accepted', async () => {
    const email = signedInEmail()
    const password = 'Two-Factor-Pässword-4'
    accounts.clear()
    await registerWithOpaque('Ada', email, password)
    vaultKeyStore.clearKey()
    twoFactorCode = '123456'

    const { legacy, verifyCode } = await signInWithOpaque(email, password)
    expect(legacy).toBe(false)
    expect(vaultKeyStore.getKey()).toBeNull()
    await expect(verifyCode!('000000')).rejects.toThrow()
    expect(vaultKeyStore.getKey()).toBeNull()
    // Six in total, one of them typed here.
    expect(await verifyCode!('123456')).toBe(5)
    expect(vaultKeyStore.getKey()).not.toBeNull()
    expect(await confirmPassword(password)).toBe('reauth-1')
    twoFactorCode = null
  }, 120_000)
})
