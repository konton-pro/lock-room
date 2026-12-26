import { useEffect, useRef } from 'react'
import { pauseBackgroundUpdates } from '@/lib/vault-locks'

/** Returns a function that pauses background updates while `active` lasts. */
export function useBackgroundPause(active: boolean) {
  const resume = useRef<(() => void) | null>(null)
  const mounted = useRef(true)
  const end = () => {
    resume.current?.()
    resume.current = null
  }

  useEffect(() => {
    if (!active) end()
  }, [active])
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      end()
    }
  }, [])

  return async () => {
    const next = await pauseBackgroundUpdates()
    if (mounted.current) resume.current = next
    else next()
  }
}
