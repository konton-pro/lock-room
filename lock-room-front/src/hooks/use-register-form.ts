import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { generateRandomKey } from '@/lib/crypto/keys'
import { opaqueClient } from '@/lib/crypto/opaque'
import { wrapVaultKey } from '@/lib/crypto/vault-key-wrap'
import { finishRegistration, startRegistration } from '@/services/opaque-auth'
import {
  generateRecoveryKey,
  hashRecoveryKey,
  encryptMasterKeyWithRecoveryKey,
} from '@/lib/crypto/recovery-crypto'

export const registerSchema = z
  .object({
    name: z.string().min(1, 'NAME_REQUIRED'),
    email: z.string().email('INVALID_EMAIL_FORMAT'),
    password: z.string().min(8, 'MIN_8_CHARS_REQUIRED'),
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'PASSWORDS_DO_NOT_MATCH',
        path: ['confirmPassword'],
      })
    }
  })

const registerWithOpaque = async (
  name: string,
  email: string,
  password: string,
) => {
  const registration = await opaqueClient.startRegistration(password)
  const started = await startRegistration(
    email,
    registration.registrationRequest,
  )
  const { registrationRecord, exportKey } =
    await opaqueClient.finishRegistration(
      registration.clientRegistrationState,
      started.registrationResponse,
      password,
    )
  const vaultKey = generateRandomKey()
  const recoveryKey = generateRecoveryKey()
  const [wrapped, recoveryKeyHash, recovery] = await Promise.all([
    wrapVaultKey(exportKey, started.accountId, vaultKey),
    hashRecoveryKey(recoveryKey),
    encryptMasterKeyWithRecoveryKey(vaultKey, recoveryKey),
  ])
  await finishRegistration({
    flowId: started.flowId,
    name,
    registrationRecord,
    ...wrapped,
    recoveryKeyHash,
    recoveryEncryptedPayload: recovery.encrypted,
    recoveryIv: recovery.iv,
    recoveryTag: recovery.tag,
  })
  return recoveryKey
}

export const useRegisterForm = () => {
  const [isError, setError] = useState(false)
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null)
  const navigate = useNavigate()

  const { mutateAsync, reset } = useMutation({
    mutationFn: (value: { name: string; email: string; password: string }) =>
      registerWithOpaque(value.name, value.email, value.password),
  })
  const resetMutation = () => {
    reset()
    setError(false)
  }

  const form = useForm({
    validators: { onSubmit: registerSchema },
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    onSubmit: async ({ value }) => {
      setError(false)
      try {
        const key = await mutateAsync({
          name: value.name,
          email: value.email.toLowerCase(),
          password: value.password,
        })
        setRecoveryKey(key)
      } catch {
        setError(true)
      }
    },
  })

  const onRecoveryAcknowledged = () => navigate({ to: '/login' })

  return { form, isError, resetMutation, recoveryKey, onRecoveryAcknowledged }
}
