import type { TranslationKey } from '@/lib/i18n'

export function manualInstructions({
  userAgent,
  maxTouchPoints,
}: Navigator): TranslationKey | null {
  if (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  )
    return 'install.homeScreenSteps'

  const safari = /Macintosh.*Version\/(\d+).*Safari\//.exec(userAgent)
  if (safari && Number(safari[1]) >= 17) return 'install.dockSteps'
  return null
}
