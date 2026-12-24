import { useRouterState } from '@tanstack/react-router'
import { useI18n } from '@/lib/i18n'
import { getRouteTitle } from '@/lib/page-title'

export const PageMeta = () => {
  const { locale, t } = useI18n()
  const routeId = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId,
  })

  return (
    <>
      <title>{getRouteTitle(routeId, locale)}</title>
      {routeId === '/generator' && (
        <meta name="description" content={t('generator.metaDescription')} />
      )}
    </>
  )
}
