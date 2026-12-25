import { useEffect, useRef } from 'react'
import type { QueryObserverResult, RefetchOptions } from '@tanstack/react-query'

/**
 * Reads again when the person comes back to the page, also from the browser
 * extension's popup, which takes the focus without hiding the page.
 */
export function useRefetchOnReturn(
  refetch: (options?: RefetchOptions) => Promise<QueryObserverResult>,
) {
  const latest = useRef(refetch)
  latest.current = refetch

  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === 'hidden') return
      // Both events fire when switching tabs. One request is enough.
      void latest.current({ cancelRefetch: false })
    }
    window.addEventListener('focus', onReturn)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      window.removeEventListener('focus', onReturn)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [])
}
