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

const COPIED_FEEDBACK_MS = 1500
const TYPES = ['lowercase', 'uppercase', 'numbers', 'symbols'] as const

export function usePasswordGenerator() {
  const [options, setOptions] = useState<PasswordOptions>(
    defaultPasswordOptions,
  )
  // Empty until mounted: random output must never be rendered on the server.
  const [password, setPassword] = useState('')
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const saved = loadPasswordOptions()
    setOptions(saved)
    setPassword(generatePassword(saved))
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const regenerate = useCallback(() => {
    setPassword(generatePassword(options))
    setCopied(false)
  }, [options])

  const update = useCallback(
    (next: Partial<PasswordOptions>) => {
      const merged = { ...options, ...next }
      if (!TYPES.some((type) => merged[type])) return
      setOptions(merged)
      setPassword(generatePassword(merged))
      setCopied(false)
      savePasswordOptions(merged)
    },
    [options],
  )

  const copy = useCallback(async () => {
    if (!password || typeof navigator.clipboard === 'undefined') return
    try {
      await navigator.clipboard.writeText(password)
    } catch {
      return
    }
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS)
  }, [password])

  return {
    options,
    password,
    ready: password !== '',
    strength: estimateStrength(options),
    copied,
    update,
    regenerate,
    copy,
  }
}
