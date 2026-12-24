import { useState } from 'react'
import { AlertTriangle, Check, Download } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { exportVaultEntries } from '@/lib/vault-transfer-client'
import type {
  ExportProgress,
  ExportVaultResult,
} from '@/lib/vault-transfer-client'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { VaultDialog } from './vault-dialog'

type Props = {
  itemCount: number
  onClose: () => void
  demo?: boolean
  runExportOverride?: (
    onProgress: (progress: ExportProgress) => void,
  ) => Promise<ExportVaultResult>
}

function triggerJsonDownload(json: string, filename: string) {
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function ExportVaultModal({
  itemCount,
  onClose,
  demo = false,
  runExportOverride,
}: Props) {
  const { t, tPlural } = useI18n()
  const [acknowledged, setAcknowledged] = useState(false)
  const [phase, setPhase] = useState<'confirm' | 'exporting' | 'done'>(
    'confirm',
  )
  const [progress, setProgress] = useState<ExportProgress>({
    done: 0,
    total: itemCount,
  })
  const [result, setResult] = useState<ExportVaultResult | null>(null)
  const [hasError, setHasError] = useState(false)

  const runExport = async () => {
    setHasError(false)
    setPhase('exporting')
    try {
      const exported = runExportOverride
        ? await runExportOverride(setProgress)
        : await exportVaultEntries(vaultKeyStore.requireKey(), setProgress)
      triggerJsonDownload(exported.json, exported.filename)
      setResult(exported)
      setPhase('done')
    } catch {
      setHasError(true)
      setPhase('confirm')
    }
  }

  return (
    <VaultDialog
      tag={demo ? t('entry.demoTag') : 'Vault_01'}
      title={t('transfer.exportTitle')}
      busy={phase === 'exporting'}
      onClose={onClose}
    >
      {phase === 'confirm' && (
        <>
          <div className="transfer-warning" role="note">
            <AlertTriangle aria-hidden="true" />
            <div>
              <strong>{t('transfer.exportWarningTitle')}</strong>
              <p>{t('transfer.exportWarningBody')}</p>
            </div>
          </div>
          {itemCount === 0 ? (
            <p className="transfer-note">{t('transfer.exportEmpty')}</p>
          ) : (
            <>
              <p className="transfer-note">
                {t('transfer.exportReadyBefore')}
                <strong>{tPlural('common.entries', itemCount)}</strong>
                {t('transfer.exportReadyAfter')}
              </p>
              <label className="transfer-confirm">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />
                <span>{t('transfer.exportAck')}</span>
              </label>
            </>
          )}
          {hasError && <p role="alert">{t('transfer.exportError')}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="primary"
              disabled={itemCount === 0 || !acknowledged}
              onClick={() => void runExport()}
            >
              <Download />
              {t('transfer.exportBtn')}
            </button>
          </div>
        </>
      )}

      {phase === 'exporting' && (
        <div className="transfer-progress" role="status">
          <p>
            {t('transfer.exporting', {
              done: progress.done,
              total: progress.total,
            })}
          </p>
          <progress
            aria-label={t('transfer.exportProgressAria')}
            value={progress.done}
            max={progress.total || 1}
          />
        </div>
      )}

      {phase === 'done' && result && (
        <div className="transfer-result" role="status">
          <p className="transfer-success">
            <Check aria-hidden="true" />
            {tPlural('transfer.exportedBefore', result.entries.length)}
            <strong>{tPlural('common.entries', result.entries.length)}</strong>
            {t('transfer.exportedTo')}
            <code>{result.filename}</code>.
          </p>
          {result.failed.length > 0 && (
            <div className="transfer-invalid">
              <p>{tPlural('transfer.exportSkipped', result.failed.length)}</p>
              <ul>
                {result.failed.map((item) => (
                  <li key={item.cuid}>
                    <span>{item.cuid}</span>: {t(item.reason)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="bottom">
            <button type="button" className="primary" onClick={onClose}>
              {t('common.done')}
            </button>
          </div>
        </div>
      )}
    </VaultDialog>
  )
}
