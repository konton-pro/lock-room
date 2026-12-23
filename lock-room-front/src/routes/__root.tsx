import { Install, InstallProvider } from '@/components/install'
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { useEffect } from 'react'
import { AutoLockGuard } from '@/components/auth/auto-lock-guard'
import { formatPageTitle } from '@/lib/page-title'
import {
  clearClientSessionState,
  handleUnauthorizedSession,
  redirectToLogin,
} from '@/lib/session'
import { LOCK_BROADCAST_STORAGE, vaultKeyStore } from '@/stores/vault-key-store'
import Footer from '../components/Footer'
import Header from '../components/Header'

import TanStackQueryProvider from '../integrations/tanstack-query/root-provider'
import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'

interface MyRouterContext {
  queryClient: QueryClient
}

// Keep the browser event if installation becomes available before hydration.
const INSTALL_INIT_SCRIPT = `window.addEventListener('beforeinstallprompt',function(event){
  event.preventDefault()
  window.lockRoomPrompt=event
},{once:true})`

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'theme-color',
        content: '#030303',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: formatPageTitle(),
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        href: '/favicon-16x16.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/favicon-32x32.png',
      },
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/apple-touch-icon.png',
      },
      { rel: 'manifest', href: '/site.webmanifest' },
    ],
  }),
  shellComponent: RootDocument,
})

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => {
    const onRotation = (event: StorageEvent) => {
      if (
        event.key === 'lock-room:vault-version' &&
        event.newValue &&
        vaultKeyStore.getKey() &&
        vaultKeyStore.getVersion() !== event.newValue
      ) {
        handleUnauthorizedSession()
        return
      }
      if (
        event.key === LOCK_BROADCAST_STORAGE &&
        event.newValue &&
        vaultKeyStore.getKey()
      ) {
        clearClientSessionState({ broadcast: false })
        redirectToLogin()
      }
    }
    window.addEventListener('storage', onRotation)
    return () => window.removeEventListener('storage', onRotation)
  }, [])
  const hasOwnLayout =
    [
      '/',
      '/login',
      '/unlock',
      '/register',
      '/recover',
      '/generator',
      '/upgrade',
    ].includes(pathname) ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/settings/')

  return (
    <>
      {!hasOwnLayout && <Header />}
      {children}
      {!hasOwnLayout && <Footer />}
      {!pathname.startsWith('/settings/') && (
        <Install key={pathname} placement="floating" />
      )}
      <AutoLockGuard />
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const nonce = useRouter().options.ssr?.nonce
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: INSTALL_INIT_SCRIPT }}
        />
        <HeadContent />
      </head>
      <body
        className="antialiased [overflow-wrap:anywhere]"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        <TanStackQueryProvider>
          <InstallProvider>
            <AppShell>{children}</AppShell>
          </InstallProvider>
          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
              TanStackQueryDevtools,
            ]}
          />
        </TanStackQueryProvider>
        <Scripts />
      </body>
    </html>
  )
}
