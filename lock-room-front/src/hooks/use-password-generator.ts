import { useCallback, useEffect, useRef, useState } from 'react'
import {
  defaultPasswordOptions,
  estimateStrength,
  generatePassword,
} from '@/lib/password-generator'
import type { PasswordOptions } from '@/lib/password-generator'
import {
  loadPasswordOptions,
  savePasswordOptions,
} from '@/lib/generator-preferences'
import { copySecretToClipboard } from '@/lib/clipboard-clear'

const COPIED_FEEDBACK_MS = 1500
const TYPES = ['lowercase', 'uppercase', 'numbers', 'symbols'] as const

export function usePasswordGenerator(rememberOptions = true) {
  const [options, setOptions] = useState<PasswordOptions>(
    defaultPasswordOptions,
  )
  // Empty until mounted: random output must never be rendered on the server.
  const [password, setPassword] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  const copyAttempt = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetCopy = useCallback(() => {
    copyAttempt.current++
    if (timer.current) clearTimeout(timer.current)
    setCopyState('idle')
  }, [])

  useEffect(() => {
    const saved = rememberOptions
      ? loadPasswordOptions()
      : defaultPasswordOptions
    setOptions(saved)
    setPassword(generatePassword(saved))
    return () => {
      copyAttempt.current++
      if (timer.current) clearTimeout(timer.current)
    }
  }, [rememberOptions])

  const regenerate = useCallback(() => {
    setPassword(generatePassword(options))
    resetCopy()
  }, [options, resetCopy])

  const update = useCallback(
    (next: Partial<PasswordOptions>) => {
      const merged = { ...options, ...next }
      if (!TYPES.some((type) => merged[type])) return
      setOptions(merged)
      setPassword(generatePassword(merged))
      resetCopy()
      if (rememberOptions) savePasswordOptions(merged)
    },
    [options, resetCopy, rememberOptions],
  )

  const copy = useCallback(async () => {
    if (!password) return
    const attempt = ++copyAttempt.current
    if (timer.current) clearTimeout(timer.current)
    try {
      await copySecretToClipboard(password)
    } catch {
      if (attempt === copyAttempt.current) setCopyState('failed')
      return
    }
    if (attempt !== copyAttempt.current) return
    setCopyState('copied')
    timer.current = setTimeout(() => setCopyState('idle'), COPIED_FEEDBACK_MS)
  }, [password])

  return {
    options,
    password,
    ready: password !== '',
    strength: estimateStrength(options),
    copied: copyState === 'copied',
    copyFailed: copyState === 'failed',
    update,
    regenerate,
    copy,
  }
}
