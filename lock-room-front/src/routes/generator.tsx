import { createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '@/components/auth/auth-layout'
import { GeneratorPanel } from '@/components/generator/generator-panel'
import authCss from '@/components/auth/auth.css?url'
import generatorCss from '@/components/generator/generator.css?url'
import landingCss from '@/components/landing/landing.css?url'

export const Route = createFileRoute('/generator')({
  component: GeneratorPage,
  head: () => ({
    links: [landingCss, authCss, generatorCss].map((href) => ({
      rel: 'stylesheet',
      href,
    })),
  }),
})

function GeneratorPage() {
  return (
    <AuthLayout screen="generator">
      <GeneratorPanel standalone />
    </AuthLayout>
  )
}
