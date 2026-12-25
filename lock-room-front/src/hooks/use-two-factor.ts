import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { extensionQueries } from '@/queries/extension'
import { twoFactorMutations, twoFactorQueries } from '@/queries/two-factor'
import { isCompleteCode, toTwoFactorError } from '@/lib/two-factor'
import type { TwoFactorError } from '@/lib/two-factor'
import type { TranslationKey } from '@/lib/i18n'
import { vaultKeyStore } from '@/stores/vault-key-store'
import type { TwoFactorSetup } from '@/types/two-factor'

type Phase = 'idle' | 'password' | 'scan' | 'codes' | 'replace' | 'disable'

export function useTwoFactor() {
  const client = useQueryClient()
  // Accounts still on the v1 sign-in must upgrade first.
  const supported = vaultKeyStore.getAuthVersion() === 2
  const status = useQuery({ ...twoFactorQueries.status(), enabled: supported })
  const setupMutation = useMutation(twoFactorMutations.setup())
  const enableMutation = useMutation(twoFactorMutations.enable())
  const replaceMutation = useMutation(twoFactorMutations.replaceCodes())
  const disableMutation = useMutation(twoFactorMutations.disable())

  const [phase, setPhase] = useState<Phase>('idle')
  const [password, setPasswordValue] = useState('')
  const [code, setCodeValue] = useState('')
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null)
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [error, setError] = useState<TwoFactorError | null>(null)
  const [noticeKey, setNoticeKey] = useState<TranslationKey | null>(null)
  const [shakeKey, setShakeKey] = useState(0)

  const open = (next: Phase) => {
    setPhase(next)
    setPasswordValue('')
    setCodeValue('')
    setSetup(null)
    setBackupCodes([])
    setError(null)
    setNoticeKey(null)
  }

  const fail = (reason: TwoFactorError) => {
    setError(reason)
    setShakeKey((prev) => prev + 1)
  }

  const refresh = () =>
    client.invalidateQueries({ queryKey: twoFactorQueries.status().queryKey })

  const run = async (action: () => Promise<void>) => {
    setError(null)
    try {
      await action()
    } catch (cause) {
      const reason = await toTwoFactorError(cause, code)
      setCodeValue('')
      fail(reason)
    } finally {
      // Drop the password, secret and codes the mutations still hold.
      setupMutation.reset()
      enableMutation.reset()
      replaceMutation.reset()
      disableMutation.reset()
    }
    // Also after a failure: the change may have been saved before a lost reply.
    void refresh()
    // Turning two-factor on disconnects the extension.
    void client.invalidateQueries({
      queryKey: extensionQueries.status().queryKey,
    })
  }

  const submitPassword = () => {
    if (!password) {
      fail({ key: 'security.error.currentRequired' })
      return
    }
    return run(async () => {
      const started = await setupMutation.mutateAsync(password)
      open('scan')
      setSetup(started)
    })
  }

  const submitCode = () => {
    if (!isCompleteCode(code)) {
      fail({ key: 'twoFactor.error.incomplete' })
      return
    }
    return run(async () => {
      if (phase === 'disable') {
        await disableMutation.mutateAsync(code)
        open('idle')
        setNoticeKey('twoFactor.notice.disabled')
        return
      }
      const mutation = phase === 'scan' ? enableMutation : replaceMutation
      const issued = await mutation.mutateAsync(code)
      open('codes')
      setBackupCodes(issued.backupCodes)
    })
  }

  return {
    supported,
    enabled: status.data?.enabled ?? false,
    backupCodesLeft: status.data?.backupCodesLeft ?? 0,
    ready: status.isSuccess,
    failed: status.isError,
    retry: () => void status.refetch(),
    busy:
      setupMutation.isPending ||
      enableMutation.isPending ||
      replaceMutation.isPending ||
      disableMutation.isPending,
    phase,
    open,
    password,
    setPassword: (value: string) => {
      setPasswordValue(value)
      setError(null)
    },
    code,
    setCode: (value: string) => {
      setCodeValue(value)
      setError(null)
    },
    setup,
    backupCodes,
    error,
    noticeKey,
    shakeKey,
    submitPassword,
    submitCode,
  }
}
