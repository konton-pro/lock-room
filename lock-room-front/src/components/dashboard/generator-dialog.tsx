import { GeneratorPanel } from '@/components/generator/generator-panel'
import { useI18n } from '@/lib/i18n'
import { VaultDialog } from './vault-dialog'

export function GeneratorDialog({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (password: string) => void
}) {
  const { t } = useI18n()
  return (
    <VaultDialog
      title={t('generator.dialogTitle')}
      tag={t('generator.dialogTag')}
      onClose={onClose}
    >
      <p>{t('generator.dialogIntro')}</p>
      <GeneratorPanel onUse={onSave} useLabel={t('generator.saveAsEntry')} />
    </VaultDialog>
  )
}
