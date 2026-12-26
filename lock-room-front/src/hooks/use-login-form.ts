import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { HTTPError } from 'ky'
import { z } from '@/lib/zod'
import { authMutations } from '@/queries/auth'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { legacyUpgradeStore } from '@/stores/legacy-upgrade-store'
import { unwrapMasterKey } from '@/lib/crypto/master-key'
import { signInWithOpaque } from '@/lib/opaque-sign-in'
import type { VerifyCode } from '@/lib/opaque-sign-in'

const loginSchema = z.object({
  email: z.string().email('INVALID_EMAIL_FORMAT'),
  password: z.string().min(8, 'MIN_8_CHARS_REQUIRED'),
})

export type LoginError =
  | 'credentials'
  | 'legacy-disabled'
  | 'rate-limited'
  | 'challenge-expired'

const toLoginError = (error: unknown): LoginError => {
  const status = error instanceof HTTPError ? error.response.status : null
  if (status === 403) return 'legacy-disabled'
  if (status === 429) return 'rate-limited'
  return 'credentials'
}

export const useLoginForm = () => {
  const [error, setError] = useState<LoginError | null>(null)
  const [verifyCode, setVerifyCode] = useState<VerifyCode | null>(null)
  const navigate = useNavigate()

  const { mutateAsync, reset } = useMutation(authMutations.login())
  const resetMutation = () => {
    reset()
    setError(null)
  }

  const signInLegacy = async (email: string, password: string) => {
    const data = await mutateAsync({ email, password })
    const vaultKeyHex = await unwrapMasterKey(data, password)
    await vaultKeyStore.unlock(vaultKeyHex, {
      version: data.vaultVersion ?? null,
      accountId: null,
      authVersion: 1,
      name: data.name,
    })
    legacyUpgradeStore.set({ password, vaultKeyHex })
  }

  const form = useForm({
    validators: { onSubmit: loginSchema },
    defaultValues: { email: '', password: '' },
    onSubmit: async ({ value }) => {
      setError(null)
      const email = value.email.toLowerCase()
      try {
        const { legacy, verifyCode: challenge } = await signInWithOpaque(
          email,
          value.password,
        )
        if (challenge) {
          form.setFieldValue('password', '')
          setVerifyCode(() => challenge)
          return
        }
        if (!legacy) {
          navigate({ to: '/dashboard' })
          return
        }
        await signInLegacy(email, value.password)
        navigate({ to: '/upgrade' })
      } catch (cause) {
        setError(toLoginError(cause))
      }
    },
  })

  const leaveChallenge = (reason: LoginError | null) => {
    setVerifyCode(null)
    setError(reason)
  }

  return {
    form,
    error,
    isError: error !== null,
    resetMutation,
    verifyCode,
    leaveChallenge,
  }
}
