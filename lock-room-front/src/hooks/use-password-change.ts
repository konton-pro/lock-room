import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useBlocker } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import {
  reencryptOpaqueVault,
  reencryptVault,
} from '@/lib/crypto/password-change'
import { reauthenticate } from '@/lib/opaque-reauth'
import { InvalidCredentialsError } from '@/lib/opaque-sign-in'
import {
  prepareChange,
  prepareOpaqueChange,
  resolveChange,
  submitChange,
  submitOpaqueChange,
} from '@/services/password-change'
import type { ChangeId } from '@/services/password-change'
import type { TranslationKey } from '@/lib/i18n'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { useBackgroundPause } from './use-background-pause'

const empty = { currentPassword: '', newPassword: '', confirmPassword: '' }
type Fields = typeof empty
type Errors = Partial<Record<keyof Fields | 'form', TranslationKey>>
type Phase =
  | 'form'
  | 'preparing'
  | 'encrypting'
  | 'confirm'
  | 'saving'
  | 'checking'
  | 'unknown'
  | 'expired'
  | 'success'
type Pending = {
  id: ChangeId
  oldKey: string
  masterKey: string
  accountId: string | null
  authVersion: 1 | 2
  size: number
  upload?: () => Promise<void>
}
type Rotation = Omit<Pending, 'id' | 'accountId' | 'authVersion'> & {
  generatedKey: string
}
function validate(fields: Fields) {
  const errors: Errors = {}
  if (!fields.currentPassword)
    errors.currentPassword = 'security.error.currentRequired'
  if (fields.newPassword.length < 8)
    errors.newPassword = 'auth.error.MIN_8_CHARS_REQUIRED'
  else if (fields.currentPassword === fields.newPassword)
    errors.newPassword = 'security.error.samePassword'
  if (!fields.confirmPassword || fields.newPassword !== fields.confirmPassword)
    errors.confirmPassword = 'auth.error.PASSWORDS_DO_NOT_MATCH'
  return errors
}

export function usePasswordChange() {
  const client = useQueryClient()
  const [fields, setFields] = useState(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [phase, setPhase] = useState<Phase>('form')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)
  const pending = useRef<Pending | null>(null)
  const locked = !['form', 'success', 'expired'].includes(phase)
  const pauseBackground = useBackgroundPause(locked)
  useBlocker({
    shouldBlockFn: () => locked,
    disabled: !locked,
    enableBeforeUnload: locked,
  })

  function field(id: keyof Fields) {
    return {
      id,
      value: fields[id],
      error: errors[id],
      placeholder: '',
      onChange(value: string) {
        setFields((prev) => ({ ...prev, [id]: value }))
        setErrors((prev) => ({ ...prev, [id]: undefined, form: undefined }))
      },
      onBlur() {
        setErrors((prev) => ({ ...prev, [id]: validate(fields)[id] }))
      },
    }
  }

  function expire() {
    pending.current = null
    setFields(empty)
    setGeneratedKey(null)
    client.clear()
    vaultKeyStore.clearKey()
    setPhase('expired')
  }

  async function finish(committed: boolean) {
    const change = pending.current
    if (!change) return
    pending.current = null
    client.clear()
    const restored = await vaultKeyStore
      .unlock(committed ? change.masterKey : change.oldKey, {
        version: committed ? change.id.changeId : change.id.previousVersion,
        accountId: change.accountId,
        authVersion: change.authVersion,
      })
      .then(
        () => true,
        () => false,
      )
    if (!restored) {
      expire()
      return
    }
    if (committed) {
      setPhase('success')
      vaultKeyStore.notifyRotation(change.id.changeId)
    } else {
      setErrors({ form: 'security.error.unchanged' })
      setPhase('form')
    }
  }

  async function check() {
    if (!pending.current) return
    setPhase('checking')
    try {
      const { status } = await resolveChange(pending.current.id)
      if (status !== 'committed' && status !== 'unchanged')
        throw new Error('Unexpected result')
      await finish(status === 'committed')
    } catch (error) {
      if (
        error instanceof HTTPError &&
        [401, 409].includes(error.response.status)
      ) {
        expire()
        return
      }
      setPhase('unknown')
    }
  }

  async function submit() {
    if (phase !== 'form') return
    const issues = validate(fields)
    setErrors(issues)
    if (Object.keys(issues).length) return
    setPhase('preparing')
    const { currentPassword, newPassword } = fields
    const accountId = vaultKeyStore.getAccountId()
    const authVersion = vaultKeyStore.getAuthVersion()
    const onProgress = (done: number, total: number) => {
      setPhase('encrypting')
      setProgress({ done, total })
    }
    const isCurrent = (previousVersion: string | null) =>
      !!vaultKeyStore.getKey() && previousVersion === vaultKeyStore.getVersion()
    const rotate = async (): Promise<
      (Rotation & { snapshot: ChangeId }) | null
    > => {
      if (authVersion === 1) {
        const snapshot = await prepareChange(currentPassword)
        if (!isCurrent(snapshot.previousVersion)) return null
        setFields(empty)
        const result = await reencryptVault(
          snapshot,
          currentPassword,
          newPassword,
          onProgress,
        )
        return {
          ...result,
          snapshot,
          size: new Blob([JSON.stringify(result.payload)]).size,
          upload: () => submitChange(result.payload),
        }
      }
      if (!accountId) return null
      const reauth = await reauthenticate(currentPassword, newPassword)
      const snapshot = await prepareOpaqueChange(reauth.reauthId)
      if (!isCurrent(snapshot.previousVersion)) return null
      setFields(empty)
      const result = await reencryptOpaqueVault(
        snapshot,
        accountId,
        reauth,
        onProgress,
      )
      return {
        ...result,
        snapshot,
        size: new Blob([JSON.stringify(result.payload)]).size,
        upload: () => submitOpaqueChange(result.payload),
      }
    }
    try {
      // An entry updated after the snapshot would make the change fail.
      await pauseBackground()
      const rotation = await rotate()
      if (!rotation) {
        expire()
        return
      }
      const {
        snapshot,
        masterKey,
        oldKey,
        size,
        upload,
        generatedKey: replacement,
      } = rotation
      if (size > 16 * 1024 * 1024) {
        setErrors({
          form: 'security.error.tooLarge',
        })
        setPhase('form')
        return
      }
      const { changeId, previousVersion } = snapshot
      pending.current = {
        id: { changeId, previousVersion },
        masterKey,
        oldKey,
        accountId,
        authVersion,
        size,
        upload,
      }
      setGeneratedKey(replacement)
      setPhase('confirm')
    } catch (error) {
      const status =
        error instanceof HTTPError ? error.response.status : undefined
      if (status === 401) {
        expire()
        return
      } else if (status === 403 || error instanceof InvalidCredentialsError) {
        setErrors({ currentPassword: 'security.error.incorrectCurrent' })
      } else {
        setErrors({
          form:
            status === 429
              ? 'login.error.rateLimited'
              : 'security.error.unchanged',
        })
      }
      setPhase('form')
    }
  }

  function cancel() {
    pending.current = null
    setFields(empty)
    setErrors({})
    setGeneratedKey(null)
    setPhase('form')
  }

  async function confirm() {
    const change = pending.current
    if (!change?.upload) return
    const upload = change.upload
    delete change.upload
    setGeneratedKey(null)
    setPhase('saving')
    vaultKeyStore.clearKey()
    try {
      await upload()
    } catch (error) {
      const status =
        error instanceof HTTPError ? error.response.status : undefined
      if (status === 401) expire()
      else if (status && [413, 422, 429].includes(status)) await finish(false)
      else await check()
      return
    }
    await finish(true)
  }

  return {
    field,
    submit,
    check,
    errors,
    phase,
    progress,
    locked,
    generatedKey,
    confirm,
    cancel,
  }
}
