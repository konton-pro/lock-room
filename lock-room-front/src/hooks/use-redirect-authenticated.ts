import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { getContext } from '@/integrations/tanstack-query/root-provider'
import { hasUnlockedSession } from '@/lib/session'

/**
 * Public pages (landing, login, register, recover) should not be shown to a
 * user who is already signed in. Runs in the browser only, where the session
 * cookie is available.
 */
export const useRedirectAuthenticated = (enabled = true): void => {
  const navigate = useNavigate()

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    void hasUnlockedSession(getContext().queryClient).then((unlocked) => {
      if (unlocked && !cancelled) navigate({ to: '/dashboard', replace: true })
    })

    return () => {
      cancelled = true
    }
  }, [enabled, navigate])
}
