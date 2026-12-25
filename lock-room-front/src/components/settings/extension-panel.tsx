import { Puzzle, ShieldCheck } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDate } from '@/components/dashboard/dashboard-utils'
import { useRefetchOnReturn } from '@/hooks/use-refetch-on-return'
import { useI18n } from '@/lib/i18n'
import { extensionMutations, extensionQueries } from '@/queries/extension'
import { SecurityRow } from './security-row'

export function ExtensionPanel() {
  const { locale, t } = useI18n()
  const client = useQueryClient()
  // The extension connects on its own, so what the dashboard read may be old.
  const status = useQuery({ ...extensionQueries.status(), staleTime: 0 })
  useRefetchOnReturn(status.refetch)
  const disconnect = useMutation({
    ...extensionMutations.disconnect(),
    // Also after a failure: it may have ended before a lost reply.
    onSettled: () =>
      client.invalidateQueries({
        queryKey: extensionQueries.status().queryKey,
      }),
  })

  const connected = status.data?.connected ?? false
  // Nothing to show until this server accepts an extension.
  if (!status.isError && !connected && !status.data?.available) return null

  const { connectedAt, lastUsedAt } = status.data ?? {}
  return (
    <SecurityRow
      icon={Puzzle}
      title={t('extension.title')}
      enabled={status.data && connected}
      enabledLabels={{
        on: t('extension.connected'),
        off: t('extension.disconnected'),
      }}
      description={t('extension.description')}
      note={
        connected && connectedAt && lastUsedAt
          ? t('extension.usage', {
              connected: formatDate(connectedAt, locale),
              used: formatDate(lastUsedAt, locale),
            })
          : undefined
      }
      action={
        connected && (
          <button
            type="button"
            className="ghost pin-remove"
            disabled={disconnect.isPending}
            onClick={() => disconnect.mutate()}
          >
            {disconnect.isPending
              ? t('common.processing')
              : t('extension.disconnectBtn')}
          </button>
        )
      }
    >
      {status.isError && (
        <>
          <p className="auth-error" role="alert">
            {t('extension.error.status')}
          </p>
          <div className="pin-actions">
            <button
              type="button"
              className="ghost"
              onClick={() => void status.refetch()}
            >
              {t('common.retry')}
            </button>
          </div>
        </>
      )}
      {disconnect.isError && connected && (
        <p className="auth-error" role="alert">
          {t('extension.error.disconnect')}
        </p>
      )}
      {disconnect.isSuccess && !connected && (
        <p className="pin-notice" role="status">
          <ShieldCheck size={14} aria-hidden="true" />
          {t('extension.notice.disconnected')}
        </p>
      )}
    </SecurityRow>
  )
}
