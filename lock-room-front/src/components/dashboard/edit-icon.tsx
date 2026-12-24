import { useState } from 'react'
import { useI18n } from '@/lib/i18n'
import type { VaultHeader } from '@/lib/vault-header'
import { useUpdateIcon } from '@/hooks/use-update-icon'
import { IconPicker } from './entry-icon'
import { VaultDialog } from './vault-dialog'

export function EditIcon({
  id,
  header,
  onClose,
}: {
  id: string
  header: VaultHeader
  onClose: () => void
}) {
  const { t } = useI18n()
  const [choice, setChoice] = useState(header.icon)
  const update = useUpdateIcon(id, onClose)
  return (
    <VaultDialog
      title={t('icons.editTitle')}
      tag="Vault_01"
      onClose={onClose}
      busy={update.isPending}
    >
      <p>{header.title}</p>
      <fieldset disabled={update.isPending}>
        <IconPicker title={header.title} icon={choice} onChange={setChoice} />
        {update.isError && <p role="alert">{t('icons.saveError')}</p>}
        <div className="bottom">
          <button className="ghost" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button
            className="primary"
            disabled={choice === header.icon}
            onClick={() => update.mutate({ ...header, icon: choice })}
          >
            {update.isPending ? t('common.saving') : t('icons.saveIcon')}
          </button>
        </div>
      </fieldset>
    </VaultDialog>
  )
}
