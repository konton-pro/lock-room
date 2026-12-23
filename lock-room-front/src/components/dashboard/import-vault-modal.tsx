import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Star, Upload } from 'lucide-react'
import { IMPORT_FORMAT_LABELS, parseImportFile } from '@/lib/vault-transfer'
import type {
  ImportCandidate,
  InvalidImportRow,
  ParsedImportResult,
} from '@/lib/vault-transfer'
import { importVaultEntries } from '@/lib/vault-transfer-client'
import type {
  ImportProgress,
  ImportVaultResult,
} from '@/lib/vault-transfer-client'
import { vaultQueries } from '@/queries/vault'
import { vaultKeyStore } from '@/stores/vault-key-store'
import { VaultDialog } from './vault-dialog'

type Props = {
  onClose: () => void
  demo?: boolean
  runImportOverride?: (
    candidates: ImportCandidate[],
    onProgress: (progress: ImportProgress) => void,
  ) => Promise<ImportVaultResult>
}

export function ImportVaultModal({
  onClose,
  demo = false,
  runImportOverride,
}: Props) {
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<'pick' | 'preview' | 'importing' | 'done'>(
    'pick',
  )
  const [filename, setFilename] = useState('')
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ImportProgress>({
    done: 0,
    total: 0,
    created: 0,
    failed: 0,
  })
  const [createdCount, setCreatedCount] = useState(0)
  const [skippedRows, setSkippedRows] = useState<InvalidImportRow[]>([])

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    try {
      const content = await file.text()
      const result = parseImportFile(content, file.name)
      setFilename(file.name)
      setParsed(result)
      setPhase('preview')
    } catch (err) {
      setParsed(null)
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read the selected file.',
      )
    }
  }

  const runImport = async () => {
    if (!parsed || parsed.valid.length === 0) return
    setError(null)
    setPhase('importing')
    try {
      const outcome = runImportOverride
        ? await runImportOverride(parsed.valid, setProgress)
        : await importVaultEntries(
            parsed.valid,
            vaultKeyStore.requireKey(),
            setProgress,
          )
      setCreatedCount(outcome.created)
      setSkippedRows([...parsed.invalid, ...outcome.failed])
      if (!runImportOverride) {
        void queryClient.invalidateQueries({
          queryKey: vaultQueries.list().queryKey,
        })
      }
      setPhase('done')
    } catch {
      setError('Could not encrypt and import entries. Try again.')
      setPhase('preview')
    }
  }

  const resetPicker = () => {
    setParsed(null)
    setFilename('')
    setError(null)
    setPhase('pick')
  }

  return (
    <VaultDialog
      tag={demo ? 'Demo vault' : 'Vault_01'}
      title="Import vault."
      busy={phase === 'importing'}
      onClose={onClose}
    >
      {phase === 'pick' && (
        <>
          <p>
            Import from <strong>Lock Room JSON</strong>,{' '}
            <strong>Bitwarden CSV</strong> or <strong>Chrome CSV</strong>. Every
            entry is parsed and encrypted locally before upload.
          </p>
          <label className="transfer-file">
            Select backup file (.json or .csv)
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              aria-label="Import file"
              onChange={(event) =>
                void handleFileChange(event.target.files?.[0])
              }
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
          </div>
        </>
      )}

      {phase === 'preview' && parsed && (
        <>
          <div className="transfer-summary">
            <span className="transfer-badge">
              {IMPORT_FORMAT_LABELS[parsed.format]}
            </span>
            <span className="transfer-filename">{filename}</span>
          </div>
          <p className="transfer-note">
            <strong>
              {parsed.valid.length}{' '}
              {parsed.valid.length === 1 ? 'entry' : 'entries'}
            </strong>{' '}
            will be encrypted and created
            {parsed.invalid.length > 0 && (
              <>
                {' · '}
                <span>
                  {parsed.invalid.length} invalid{' '}
                  {parsed.invalid.length === 1 ? 'row' : 'rows'} will be skipped
                </span>
              </>
            )}
            .
          </p>

          {parsed.valid.length > 0 && (
            <ul className="transfer-list" aria-label="Entries to import">
              {parsed.valid.slice(0, 50).map((entry) => (
                <li key={`${entry.row}-${entry.title}`}>
                  <span className="transfer-entry-title">
                    {entry.favorite && <Star aria-label="Favorite" />}
                    {entry.title}
                  </span>
                  {entry.tags.length > 0 && (
                    <span className="transfer-entry-tags">
                      {entry.tags.map((tag) => `#${tag}`).join(' ')}
                    </span>
                  )}
                </li>
              ))}
              {parsed.valid.length > 50 && (
                <li className="transfer-more">
                  +{parsed.valid.length - 50} more entries
                </li>
              )}
            </ul>
          )}

          {parsed.invalid.length > 0 && (
            <div className="transfer-invalid">
              <p>Invalid rows to be ignored:</p>
              <ul>
                {parsed.invalid.map((item) => (
                  <li key={`${item.row}-${item.label}`}>
                    <span>
                      Row {item.row} ({item.label})
                    </span>{' '}
                    — {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p role="alert">{error}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={resetPicker}>
              Change file
            </button>
            <button
              type="button"
              className="primary"
              disabled={parsed.valid.length === 0}
              onClick={() => void runImport()}
            >
              <Upload />
              Import {parsed.valid.length}{' '}
              {parsed.valid.length === 1 ? 'entry' : 'entries'}
            </button>
          </div>
        </>
      )}

      {phase === 'importing' && (
        <div className="transfer-progress" role="status">
          <p>
            Encrypting and uploading entries ({progress.done} / {progress.total}
            )…
          </p>
          <progress
            aria-label="Import progress"
            value={progress.done}
            max={progress.total || 1}
          />
        </div>
      )}

      {phase === 'done' && (
        <div className="transfer-result" role="status">
          <p className="transfer-success">
            <Check aria-hidden="true" />
            Imported{' '}
            <strong>
              {createdCount} {createdCount === 1 ? 'entry' : 'entries'}
            </strong>
            .
          </p>
          {skippedRows.length > 0 && (
            <div className="transfer-invalid">
              <p>
                Skipped {skippedRows.length} invalid or failed{' '}
                {skippedRows.length === 1 ? 'entry' : 'entries'}:
              </p>
              <ul>
                {skippedRows.map((item) => (
                  <li key={`${item.row}-${item.label}-${item.reason}`}>
                    <span>
                      Row {item.row} ({item.label})
                    </span>{' '}
                    — {item.reason}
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
