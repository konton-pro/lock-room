import type { DeleteVaultEntryRequest } from '@/hooks/use-delete-vault-entry'
import { isDecryptFailure } from '@/hooks/vault-card-utils'
import { useI18n } from '@/lib/i18n'
import { VaultDialog } from './vault-dialog'

type Props = {
  entry: DeleteVaultEntryRequest
  isDeleting: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => Promise<void>
}
export function DeleteVaultConfirmModal({
  entry,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: Props) {
  const { t } = useI18n()
  const target =
    entry.title && !isDecryptFailure(entry.title)
      ? '“' + entry.title + '”'
      : entry.formattedId
  return (
    <VaultDialog
      tag={entry.formattedId}
      title={t('delete.title')}
      busy={isDeleting}
      onClose={onCancel}
    >
      <p>{t('delete.body', { target })}</p>
      {error && <p role="alert">{t('delete.error')}</p>}
      <div className="bottom">
        <button className="ghost" disabled={isDeleting} onClick={onCancel}>
          {t('common.cancel')}
        </button>
        <button
          className="primary"
          disabled={isDeleting}
          onClick={() => void onConfirm()}
        >
          {isDeleting ? t('delete.deleting') : t('delete.confirm')}
        </button>
      </div>
    </VaultDialog>
  )
}
