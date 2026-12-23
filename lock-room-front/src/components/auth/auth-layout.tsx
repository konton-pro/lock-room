import { Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { VaultArt } from '@/components/landing/vault-art'
import { ClientStatus } from '@/components/landing/site-elements'
import landingCss from '@/components/landing/landing.css?url'
import { useRedirectAuthenticated } from '@/hooks/use-redirect-authenticated'
import { formatPageTitle } from '@/lib/page-title'
import authCss from './auth.css?url'

export const authHead = (pageTitle?: string) => ({
  meta: pageTitle ? [{ title: formatPageTitle(pageTitle) }] : undefined,
  links: [landingCss, authCss].map((href) => ({ rel: 'stylesheet', href })),
})

const screens = {
  login: {
    label: 'Authentication',
    title: 'Welcome back.',
    intro: 'Sign in to access your encrypted vault.',
    status: 'VAULT_ACCESS',
    shape: 'fingerprint',
    caption: 'Your secrets.',
  },
  register: {
    label: 'Registration',
    title: 'Create your vault.',
    intro: 'One private vault for all your secrets.',
    status: 'CREATE_VAULT',
    shape: 'key',
    caption: 'Your keys.',
  },
  verify: {
    label: 'Recovery · 01 / 02',
    title: 'Recover access.',
    intro:
      'Enter your email and the recovery key you saved when you created your vault.',
    status: 'VERIFY_KEY',
    shape: 'key',
    caption: 'Your keys.',
  },
  generator: {
    label: 'Tools',
    title: 'Password generator.',
    intro: 'Generated in your browser. Only your settings are saved.',
    status: 'GENERATOR',
    shape: 'key',
    caption: 'Your keys.',
  },
  reset: {
    label: 'Recovery · 02 / 02',
    title: 'New password.',
    intro:
      'Your recovery key is verified. Choose a new master password for your vault.',
    status: 'RESET_PASSWORD',
    shape: 'fingerprint',
    caption: 'Your secrets.',
  },
  unlock: {
    label: 'Quick Unlock',
    title: 'Unlock vault.',
    intro: 'Enter your PIN to decrypt your vault on this browser.',
    status: 'PIN_UNLOCK',
    shape: 'keypad',
    caption: 'Your keys.',
  },
} as const

export function AuthLayout({
  screen = 'login',
  children,
  paused = false,
}: {
  screen?: keyof typeof screens
  children: ReactNode
  paused?: boolean
}) {
  useRedirectAuthenticated(screen !== 'generator' && screen !== 'unlock')
  const content = screens[screen]
  const recovering = screen === 'verify' || screen === 'reset'
  return (
    <div
      data-screen={screen}
      className={`landing auth-page relative z-1 ${screen === 'register' ? 'register' : ''}`}
    >
      <header className="site-header site-width flex items-center justify-between">
        <Link to="/" className="brand">
          <span>[</span> LOCK-ROOM <span>]</span>
        </Link>
        <Link to="/" className="site-link">
          <ArrowLeft size={16} /> Back to home
        </Link>
      </header>
      <main className="auth-main">
        <section className="auth-panel">
          <p className="auth-label">[ {content.label} ]</p>
          <h1 aria-live="polite">{content.title}</h1>
          <p className="auth-intro">{content.intro}</p>
          {children}
          {screen !== 'unlock' && (
            <div className="auth-switch">
              {recovering ? (
                <Link to="/login">
                  <ArrowLeft size={15} /> Back to login
                </Link>
              ) : (
                <>
                  {screen === 'register'
                    ? 'Already have a vault?'
                    : screen === 'generator'
                      ? 'Need somewhere safe to keep it?'
                      : 'New to Lock Room?'}
                  <Link to={screen === 'register' ? '/login' : '/register'}>
                    {screen === 'register' ? 'Sign in' : 'Create vault'}{' '}
                    <ArrowUpRight size={15} />
                  </Link>
                </>
              )}
            </div>
          )}
        </section>
        <div className="auth-art">
          <VaultArt shape={content.shape} paused={paused} />
          <div aria-hidden="true" className="site-label">
            {content.caption}
          </div>
        </div>
      </main>
      <footer className="hero-status site-width flex items-center justify-between">
        <ClientStatus />
        <span className="section-index">{content.status}</span>
      </footer>
    </div>
  )
}
