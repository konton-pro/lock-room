import { createFileRoute } from '@tanstack/react-router'
import { HeroSection } from '@/components/landing/hero-section'
import { InsideVaultSection } from '@/components/landing/inside-vault-section'
import { FeaturesSection } from '@/components/landing/features-section'
import { ArchitectureSection } from '@/components/landing/architecture-section'
import { GeneratorSection } from '@/components/landing/generator-section'
import { SecuritySection } from '@/components/landing/security-section'
import { FaqSection } from '@/components/landing/faq-section'
import { CtaSection } from '@/components/landing/cta-section'
import { SiteHeader } from '@/components/landing/site-header'
import { SiteFooter } from '@/components/landing/site-footer'
import { useRedirectAuthenticated } from '@/hooks/use-redirect-authenticated'
import { APP_NAME, TITLE_SEPARATOR } from '@/lib/page-title'
import landingCss from '@/components/landing/landing.css?url'

export const Route = createFileRoute('/')({
  component: LandingPage,
  head: () => ({
    meta: [
      {
        title: `${APP_NAME}${TITLE_SEPARATOR}Zero-Knowledge Password Vault`,
      },
    ],
    links: [{ rel: 'stylesheet', href: landingCss }],
  }),
})

function LandingPage() {
  useRedirectAuthenticated()

  return (
    <div className="landing relative z-1" id="top">
      <SiteHeader />
      <main>
        <HeroSection />
        <FeaturesSection />
        <InsideVaultSection />
        <ArchitectureSection />
        <GeneratorSection />
        <SecuritySection />
        <FaqSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </div>
  )
}
