import { Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { VaultArt } from '@/components/landing/vault-art'
import { ClientStatus } from '@/components/landing/site-elements'
import { LanguageToggle } from '@/components/ui/language-toggle'
import landingCss from '@/components/landing/landing.css?url'
import { useRedirectAuthenticated } from '@/hooks/use-redirect-authenticated'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import authCss from './auth.css?url'

export const authHead = () => ({
  links: [landingCss, authCss].map((href) => ({ rel: 'stylesheet', href })),
})

const screens = {
  login: {
    labelKey: 'auth.login.label',
    titleKey: 'auth.login.title',
    introKey: 'auth.login.intro',
    status: 'VAULT_ACCESS',
    shape: 'fingerprint',
    captionKey: 'auth.login.caption',
  },
  register: {
    labelKey: 'auth.register.label',
    titleKey: 'auth.register.title',
    introKey: 'auth.register.intro',
    status: 'CREATE_VAULT',
    shape: 'key',
    captionKey: 'auth.register.caption',
  },
  verify: {
    labelKey: 'auth.verify.label',
    titleKey: 'auth.verify.title',
    introKey: 'auth.verify.intro',
    status: 'VERIFY_KEY',
    shape: 'key',
    captionKey: 'auth.verify.caption',
  },
  generator: {
    labelKey: 'auth.generator.label',
    titleKey: 'auth.generator.title',
    introKey: 'auth.generator.intro',
    status: 'GENERATOR',
    shape: 'key',
    captionKey: 'auth.generator.caption',
  },
  reset: {
    labelKey: 'auth.reset.label',
    titleKey: 'auth.reset.title',
    introKey: 'auth.reset.intro',
    status: 'RESET_PASSWORD',
    shape: 'fingerprint',
    captionKey: 'auth.reset.caption',
  },
  unlock: {
    labelKey: 'auth.unlock.label',
    titleKey: 'auth.unlock.title',
    introKey: 'auth.unlock.intro',
    status: 'PIN_UNLOCK',
    shape: 'keypad',
    captionKey: 'auth.unlock.caption',
  },
  twoFactor: {
    labelKey: 'auth.twoFactor.label',
    titleKey: 'auth.twoFactor.title',
    introKey: 'auth.twoFactor.intro',
    status: 'VERIFY_CODE',
    shape: 'keypad',
    captionKey: 'auth.twoFactor.caption',
  },
  failedCodes: {
    labelKey: 'auth.failedCodes.label',
    titleKey: 'auth.failedCodes.title',
    introKey: 'auth.failedCodes.intro',
    status: 'ACCOUNT_ALERT',
    shape: 'keypad',
    captionKey: 'auth.twoFactor.caption',
  },
} as const satisfies Record<
  string,
  {
    labelKey: TranslationKey
    titleKey: TranslationKey
    introKey: TranslationKey
    status: string
    shape: 'fingerprint' | 'key' | 'keypad'
    captionKey: TranslationKey
  }
>

// These appear in the middle of a sign-in and bring their own links.
const inSignIn = (screen: keyof typeof screens) =>
  screen === 'unlock' || screen === 'twoFactor' || screen === 'failedCodes'

export function AuthLayout({
  screen = 'login',
  introKey,
  children,
  paused = false,
}: {
  screen?: keyof typeof screens
  /** Replaces the screen's own intro. */
  introKey?: TranslationKey
  children: ReactNode
  paused?: boolean
}) {
  useRedirectAuthenticated(
    screen !== 'generator' && screen !== 'unlock' && screen !== 'failedCodes',
  )
  const { t } = useI18n()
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
        <div className="auth-header-actions">
          <LanguageToggle compact />
          <Link to="/" className="site-link">
            <ArrowLeft size={16} /> {t('common.backHome')}
          </Link>
        </div>
      </header>
      <main className="auth-main">
        <section className="auth-panel">
          <p className="auth-label">[ {t(content.labelKey)} ]</p>
          <h1 aria-live="polite">{t(content.titleKey)}</h1>
          <p className="auth-intro">{t(introKey ?? content.introKey)}</p>
          {children}
          {!inSignIn(screen) && (
            <div className="auth-switch">
              {recovering ? (
                <Link to="/login">
                  <ArrowLeft size={15} /> {t('common.backToLogin')}
                </Link>
              ) : (
                <>
                  {screen === 'register'
                    ? t('auth.switch.alreadyHave')
                    : screen === 'generator'
                      ? t('auth.switch.needSafe')
                      : t('auth.switch.newHere')}
                  <Link to={screen === 'register' ? '/login' : '/register'}>
                    {screen === 'register'
                      ? t('auth.switch.signIn')
                      : t('auth.switch.createVault')}{' '}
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
            {t(content.captionKey)}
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
