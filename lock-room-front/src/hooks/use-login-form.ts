import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { authMutations } from '@/queries/auth'
import { authStore } from '@/stores/auth-store'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { deriveKeyFromPassword } from '@/lib/crypto/keys'
import { decrypt } from '@/lib/crypto/cipher'
import { fromBase64 } from '@/lib/crypto/encoding'
import type { LoginResponse } from '@/types/auth'

const loginSchema = z.object({
  email: z.string().email('INVALID_EMAIL_FORMAT'),
  password: z.string().min(8, 'MIN_8_CHARS_REQUIRED'),
})

const decryptMasterKey = async (
  data: LoginResponse,
  password: string,
): Promise<string> => {
  const saltBytes = fromBase64(data.masterKeySalt)
  const wrapKey = await deriveKeyFromPassword(password, saltBytes)
  const masterKeyBytes = await decrypt(
    data.encryptedMasterKey,
    data.masterKeyIv,
    data.masterKeyTag,
    wrapKey,
  )
  return new TextDecoder().decode(masterKeyBytes)
}

export const useLoginForm = () => {
  const [isError, setError] = useState(false)
  const navigate = useNavigate()

  const { mutateAsync, reset } = useMutation(authMutations.login())
  const resetMutation = () => {
    reset()
    setError(false)
  }

  const form = useForm({
    validators: { onSubmit: loginSchema },
    defaultValues: { email: '', password: '' },
    onSubmit: async ({ value }) => {
      setError(false)
      try {
        const data = await mutateAsync({
          email: value.email.toLowerCase(),
          password: value.password,
        })
        const masterKey = await decryptMasterKey(data, value.password)
        authStore.setName(data.name)
        vaultKeyStore.setKey(masterKey)
        navigate({ to: '/dashboard' })
      } catch {
        setError(true)
      }
    },
  })

  return { form, isError, resetMutation }
}
