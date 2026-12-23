import { useState } from 'react'
import { AlertTriangle, Check, Download } from 'lucide-react'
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
  const [acknowledged, setAcknowledged] = useState(false)
  const [phase, setPhase] = useState<'confirm' | 'exporting' | 'done'>(
    'confirm',
  )
  const [progress, setProgress] = useState<ExportProgress>({
    done: 0,
    total: itemCount,
  })
  const [result, setResult] = useState<ExportVaultResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const runExport = async () => {
    setError(null)
    setPhase('exporting')
    try {
      const exported = runExportOverride
        ? await runExportOverride(setProgress)
        : await exportVaultEntries(vaultKeyStore.requireKey(), setProgress)
      triggerJsonDownload(exported.json, exported.filename)
      setResult(exported)
      setPhase('done')
    } catch {
      setError('Could not export your vault. Try again.')
      setPhase('confirm')
    }
  }

  return (
    <VaultDialog
      tag={demo ? 'Demo vault' : 'Vault_01'}
      title="Export vault."
      busy={phase === 'exporting'}
      onClose={onClose}
    >
      {phase === 'confirm' && (
        <>
          <div className="transfer-warning" role="note">
            <AlertTriangle aria-hidden="true" />
            <div>
              <strong>Plaintext file warning</strong>
              <p>
                Exporting decrypts your vault locally in your browser and saves
                an unencrypted JSON file. Keep it safe and delete it once you no
                longer need it.
              </p>
            </div>
          </div>
          {itemCount === 0 ? (
            <p className="transfer-note">
              Your vault currently has no entries to export.
            </p>
          ) : (
            <>
              <p className="transfer-note">
                Ready to export{' '}
                <strong>
                  {itemCount} {itemCount === 1 ? 'entry' : 'entries'}
                </strong>{' '}
                as Lock Room JSON.
              </p>
              <label className="transfer-confirm">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />
                <span>
                  I understand the exported file will be in unencrypted plain
                  text.
                </span>
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="primary"
              disabled={itemCount === 0 || !acknowledged}
              onClick={() => void runExport()}
            >
              <Download />
              Export JSON
            </button>
          </div>
        </>
      )}

      {phase === 'exporting' && (
        <div className="transfer-progress" role="status">
          <p>
            Decrypting entries locally ({progress.done} / {progress.total})…
          </p>
          <progress
            aria-label="Export progress"
            value={progress.done}
            max={progress.total || 1}
          />
        </div>
      )}

      {phase === 'done' && result && (
        <div className="transfer-result" role="status">
          <p className="transfer-success">
            <Check aria-hidden="true" />
            Exported{' '}
            <strong>
              {result.entries.length}{' '}
              {result.entries.length === 1 ? 'entry' : 'entries'}
            </strong>{' '}
            to <code>{result.filename}</code>.
          </p>
          {result.failed.length > 0 && (
            <div className="transfer-invalid">
              <p>
                Skipped {result.failed.length}{' '}
                {result.failed.length === 1 ? 'entry' : 'entries'} that could
                not be decrypted:
              </p>
              <ul>
                {result.failed.map((item) => (
                  <li key={item.cuid}>
                    <span>{item.cuid}</span> — {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="bottom">
            <button type="button" className="primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      )}
    </VaultDialog>
  )
}
