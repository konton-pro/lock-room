import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from '@/lib/zod'
import { registerWithOpaque } from '@/lib/opaque-register'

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
