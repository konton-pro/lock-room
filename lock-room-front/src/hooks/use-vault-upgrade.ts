import { useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import { opaqueClient } from '@/lib/crypto/opaque'
import { decryptVaultField } from '@/lib/crypto/vault-crypto'
import { unwrapVaultKey, wrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import type { WrappedVaultKey } from '@/lib/crypto/vault-key-wrap'
import { listVaultItems } from '@/services/vault'
import {
  commitUpgrade,
  startUpgrade,
  verifyUpgrade,
} from '@/services/opaque-auth'
import { legacyUpgradeStore } from '@/stores/legacy-upgrade-store'
import { vaultKeyStore } from '@/stores/vault-key-store'

export type UpgradeStep =
  | 'upgrade'
  | 'working'
  | 'confirm'
  | 'verifying'
  | 'done'
  | 'failed'

type Candidate = WrappedVaultKey & {
  flowId: string
  accountId: string
  registrationRecord: string
}

const decryptsWith = async (
  item: {
    encryptedHeader: string
    clientHeaderIv?: string | null
    clientIv: string
  },
  key: CryptoKey,
) =>
  decryptVaultField(
    item.encryptedHeader,
    item.clientHeaderIv ?? item.clientIv,
    key,
  ).then(
    () => true,
    () => false,
  )

export const useVaultUpgrade = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState<UpgradeStep>('upgrade')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const candidate = useRef<Candidate | null>(null)

  const fail = (message: string) => {
    candidate.current = null
    setConfirmation('')
    setError(message)
    setStep('failed')
  }

  const start = async () => {
    const pending = legacyUpgradeStore.get()
    if (!pending) {
      navigate({ to: '/login' })
      return
    }
    setError(null)
    setStep('working')
    try {
      const registration = await opaqueClient.startRegistration(
        pending.password,
      )
      const started = await startUpgrade(registration.registrationRequest)
      const { registrationRecord, exportKey } =
        await opaqueClient.finishRegistration(
          registration.clientRegistrationState,
          started.registrationResponse,
          pending.password,
        )
      const wrapped = await wrapVaultKey(
        exportKey,
        started.accountId,
        pending.vaultKeyHex,
      )
      candidate.current = {
        ...wrapped,
        flowId: started.flowId,
        accountId: started.accountId,
        registrationRecord,
      }
      setStep('confirm')
    } catch (cause) {
      fail(
        cause instanceof HTTPError && cause.response.status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : 'The new sign-in couldn’t be created.',
      )
    }
  }

  const verifyEntries = async (key: CryptoKey) => {
    const items = await listVaultItems()
    setProgress({ done: 0, total: items.length })
    for (const [index, item] of items.entries()) {
      if (!(await decryptsWith(item, key))) return null
      setProgress({ done: index + 1, total: items.length })
    }
    return items.length
  }

  const confirm = async () => {
    const pending = legacyUpgradeStore.get()
    const staged = candidate.current
    const key = vaultKeyStore.getKey()
    if (!pending || !staged || !key) {
      fail('The upgrade session expired.')
      return
    }
    setError(null)
    setStep('verifying')
    try {
      const login = await opaqueClient.startLogin(confirmation)
      const { loginResponse } = await verifyUpgrade({
        flowId: staged.flowId,
        registrationRecord: staged.registrationRecord,
        wrappedVaultKey: staged.wrappedVaultKey,
        wrappedVaultKeyIv: staged.wrappedVaultKeyIv,
        startLoginRequest: login.startLoginRequest,
      })
      const result = await opaqueClient.finishLogin(
        login.clientLoginState,
        loginResponse,
        confirmation,
      )
      if (!result) {
        setConfirmation('')
        setError('That password doesn’t match. Try again.')
        setStep('confirm')
        return
      }
      const reopened = await unwrapVaultKey(
        result.exportKey,
        staged.accountId,
        staged,
      )
      if (reopened !== pending.vaultKeyHex) {
        fail('The new sign-in couldn’t open your vault.')
        return
      }
      const checked = await verifyEntries(key)
      if (checked === null) {
        fail('Some entries couldn’t be checked.')
        return
      }
      await commitUpgrade(staged.flowId, result.finishLoginRequest)
      legacyUpgradeStore.clear()
      candidate.current = null
      setConfirmation('')
      vaultKeyStore.markUpgraded(staged.accountId)
      setProgress({ done: checked, total: checked })
      setStep('done')
    } catch {
      fail('The new sign-in couldn’t be confirmed.')
    }
  }

  const skip = () => {
    legacyUpgradeStore.clear()
    candidate.current = null
    navigate({ to: '/dashboard' })
  }

  return {
    step,
    error,
    progress,
    confirmation,
    setConfirmation,
    start,
    confirm,
    skip,
    openVault: () => navigate({ to: '/dashboard' }),
    retry: () => setStep('upgrade'),
  }
}
