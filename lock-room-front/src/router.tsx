import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { routeTree } from './routeTree.gen'

import { getContext } from './integrations/tanstack-query/root-provider'
import { DEFAULT_LOCALE, isSupportedLocale } from '@/lib/i18n'
import { resolveRequestLocale } from '@/lib/i18n/request-locale'

const CSP_NONCE_HEADER = 'x-csp-nonce'

const readCspNonce = createIsomorphicFn()
  .server(() => getRequestHeader(CSP_NONCE_HEADER))
  .client(() => undefined)

const readInitialLocale = createIsomorphicFn()
  .server(() =>
    resolveRequestLocale(
      getRequestHeader('cookie'),
      getRequestHeader('accept-language'),
    ),
  )
  .client(() => {
    const { lang } = document.documentElement
    return isSupportedLocale(lang) ? lang : DEFAULT_LOCALE
  })

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,

    context: { ...getContext(), initialLocale: readInitialLocale() },

    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,

    ssr: { nonce: readCspNonce() },
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
