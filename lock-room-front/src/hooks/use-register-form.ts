import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { authMutations } from '@/queries/auth'
import { generateRandomKey, deriveKeyFromPassword } from '@/lib/crypto/keys'
import { encrypt } from '@/lib/crypto/cipher'
import { toBase64 } from '@/lib/crypto/encoding'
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

const buildRegistrationPayload = async (password: string) => {
  const masterKey = generateRandomKey()
  const saltBytes = crypto.getRandomValues(new Uint8Array(16))
  const wrapKey = await deriveKeyFromPassword(password, saltBytes.buffer)
  const { encrypted, iv, tag } = await encrypt(
    new TextEncoder().encode(masterKey).buffer,
    wrapKey,
  )

  const recoveryKey = generateRecoveryKey()
  const [recoveryKeyHash, recoveryPayload] = await Promise.all([
    hashRecoveryKey(recoveryKey),
    encryptMasterKeyWithRecoveryKey(masterKey, recoveryKey),
  ])

  return {
    recoveryKey,
    masterKeyPayload: {
      encryptedMasterKey: encrypted,
      masterKeyIv: iv,
      masterKeyTag: tag,
      masterKeySalt: toBase64(saltBytes.buffer),
    },
    recoveryPayload: {
      recoveryEncryptedPayload: recoveryPayload.encrypted,
      recoveryIv: recoveryPayload.iv,
      recoveryTag: recoveryPayload.tag,
      recoveryKeyHash,
    },
  }
}

export const useRegisterForm = () => {
  const [isError, setError] = useState(false)
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null)
  const navigate = useNavigate()

  const { mutateAsync, reset } = useMutation(authMutations.register())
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
        const {
          recoveryKey: key,
          masterKeyPayload,
          recoveryPayload,
        } = await buildRegistrationPayload(value.password)
        await mutateAsync({
          name: value.name,
          email: value.email.toLowerCase(),
          password: value.password,
          ...masterKeyPayload,
          ...recoveryPayload,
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
