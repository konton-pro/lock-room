import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from '@/lib/zod'
import { recoveryMutations } from '@/queries/recovery'
import { resetWithRecoveryKey } from '@/lib/opaque-recovery'
import {
  hashRecoveryKey,
  decryptMasterKeyWithRecoveryKey,
  normalizeRecoveryKey,
} from '@/lib/crypto/recovery-crypto'

type Step = 'verify' | 'reset'

const verifySchema = z.object({
  email: z.string().email('INVALID_EMAIL_FORMAT'),
  recoveryKey: z
    .string()
    .refine(
      (v) => normalizeRecoveryKey(v).length === 64,
      'INVALID_RECOVERY_KEY_FORMAT',
    ),
})

const resetSchema = z
  .object({
    newPassword: z.string().min(8, 'MIN_8_CHARS_REQUIRED'),
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'PASSWORDS_DO_NOT_MATCH',
        path: ['confirmPassword'],
      })
    }
  })

export const useRecoverForm = () => {
  const [step, setStep] = useState<Step>('verify')
  const [vaultVersion, setVaultVersion] = useState<string | null>(null)
  const [storedEmail, setStoredEmail] = useState('')
  const [storedRecoveryKey, setStoredRecoveryKey] = useState('')
  const [masterKey, setMasterKey] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const clearError = () => setError(false)
  const navigate = useNavigate()

  const { mutateAsync: verifyKey } = useMutation(recoveryMutations.verify())

  const verifyForm = useForm({
    validators: { onSubmit: verifySchema },
    defaultValues: { email: '', recoveryKey: '' },
    onSubmit: async ({ value }) => {
      clearError()
      try {
        const normalized = normalizeRecoveryKey(value.recoveryKey)
        const recoveryKeyHash = await hashRecoveryKey(normalized)
        const response = await verifyKey({
          email: value.email.toLowerCase(),
          recoveryKeyHash,
        })
        const decrypted = await decryptMasterKeyWithRecoveryKey(
          response.encryptedPayload,
          response.iv,
          response.tag,
          normalized,
        )
        setVaultVersion(response.vaultVersion ?? null)
        setStoredEmail(value.email.toLowerCase())
        setStoredRecoveryKey(normalized)
        setMasterKey(decrypted)
        setStep('reset')
      } catch {
        setError(true)
      }
    },
  })

  const resetForm = useForm({
    validators: { onSubmit: resetSchema },
    defaultValues: { newPassword: '', confirmPassword: '' },
    onSubmit: async ({ value }) => {
      if (!masterKey) return
      clearError()
      try {
        await resetWithRecoveryKey({
          email: storedEmail,
          recoveryKey: storedRecoveryKey,
          vaultKeyHex: masterKey,
          vaultVersion,
          newPassword: value.newPassword,
        })

        navigate({ to: '/login' })
      } catch {
        setError(true)
      }
    },
  })

  return { step, verifyForm, resetForm, error, clearError }
}
