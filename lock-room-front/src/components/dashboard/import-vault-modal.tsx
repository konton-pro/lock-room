import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Star, Upload } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import {
  IMPORT_FORMAT_LABELS,
  ImportFileError,
  parseImportFile,
} from '@/lib/vault-transfer'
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
  const { t, tPlural } = useI18n()
  const rowLabel = ({ row, label }: InvalidImportRow) =>
    label === null
      ? t('transfer.importRowUnnamed', { row })
      : t('transfer.importRow', { row, label })
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<'pick' | 'preview' | 'importing' | 'done'>(
    'pick',
  )
  const [filename, setFilename] = useState('')
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null)
  const [error, setError] = useState<TranslationKey | null>(null)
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
        err instanceof ImportFileError ? err.key : 'transfer.importReadError',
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
      setError('transfer.importFailError')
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
      tag={demo ? t('entry.demoTag') : 'Vault_01'}
      title={t('transfer.importTitle')}
      busy={phase === 'importing'}
      onClose={onClose}
    >
      {phase === 'pick' && (
        <>
          <p>
            {t('transfer.importIntroBefore')}
            <strong>Lock Room JSON</strong>, <strong>Bitwarden CSV</strong>
            {t('transfer.importIntroOr')}
            <strong>Chrome CSV</strong>
            {t('transfer.importIntroAfter')}
          </p>
          <label className="transfer-file">
            {t('transfer.importFileLabel')}
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              aria-label={t('transfer.importFileAria')}
              onChange={(event) =>
                void handleFileChange(event.target.files?.[0])
              }
            />
          </label>
          {error && <p role="alert">{t(error)}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={onClose}>
              {t('common.cancel')}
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
            <strong>{tPlural('common.entries', parsed.valid.length)}</strong>
            {tPlural('transfer.importWillCreate', parsed.valid.length)}
            {parsed.invalid.length > 0 && (
              <>
                {' · '}
                <span>
                  {tPlural('transfer.importWillSkip', parsed.invalid.length)}
                </span>
              </>
            )}
            .
          </p>

          {parsed.valid.length > 0 && (
            <ul
              className="transfer-list"
              aria-label={t('transfer.importListAria')}
            >
              {parsed.valid.slice(0, 50).map((entry) => (
                <li key={`${entry.row}-${entry.title}`}>
                  <span className="transfer-entry-title">
                    {entry.favorite && (
                      <Star aria-label={t('transfer.importFavoriteAria')} />
                    )}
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
                  {tPlural('transfer.importMore', parsed.valid.length - 50)}
                </li>
              )}
            </ul>
          )}

          {parsed.invalid.length > 0 && (
            <div className="transfer-invalid">
              <p>{t('transfer.importInvalidHeading')}</p>
              <ul>
                {parsed.invalid.map((item) => (
                  <li key={`${item.row}-${item.label}`}>
                    <span>{rowLabel(item)}</span>: {t(item.reason)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p role="alert">{t(error)}</p>}
          <div className="bottom">
            <button type="button" className="ghost" onClick={resetPicker}>
              {t('transfer.importChangeFile')}
            </button>
            <button
              type="button"
              className="primary"
              disabled={parsed.valid.length === 0}
              onClick={() => void runImport()}
            >
              <Upload />
              {tPlural('transfer.importSubmit', parsed.valid.length)}
            </button>
          </div>
        </>
      )}

      {phase === 'importing' && (
        <div className="transfer-progress" role="status">
          <p>
            {t('transfer.importing', {
              done: progress.done,
              total: progress.total,
            })}
          </p>
          <progress
            aria-label={t('transfer.importProgressAria')}
            value={progress.done}
            max={progress.total || 1}
          />
        </div>
      )}

      {phase === 'done' && (
        <div className="transfer-result" role="status">
          <p className="transfer-success">
            <Check aria-hidden="true" />
            {tPlural('transfer.importedBefore', createdCount)}
            <strong>{tPlural('common.entries', createdCount)}</strong>.
          </p>
          {skippedRows.length > 0 && (
            <div className="transfer-invalid">
              <p>{tPlural('transfer.importSkippedDone', skippedRows.length)}</p>
              <ul>
                {skippedRows.map((item) => (
                  <li key={`${item.row}-${item.label}-${item.reason}`}>
                    <span>{rowLabel(item)}</span>: {t(item.reason)}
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
