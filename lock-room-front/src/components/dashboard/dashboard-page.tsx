import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LockKeyhole } from 'lucide-react'
import { VaultToolbar } from './vault-toolbar'
import { vaultQueries } from '@/queries/vault'
import { VaultArt } from '@/components/landing/vault-art'
import { useDeleteVaultEntry } from '@/hooks/use-delete-vault-entry'
import { useRefetchOnReturn } from '@/hooks/use-refetch-on-return'
import { useI18n } from '@/lib/i18n'
import { animateLayers } from './vault-layers'
import { DashboardTopBar } from './dashboard-topbar'
import { DashboardVaultContent } from './dashboard-vault-content'
import { DashboardFooterMetrics } from './dashboard-footer-metrics'
import { ExportVaultModal } from './export-vault-modal'
import { GeneratorDialog } from './generator-dialog'
import { ImportVaultModal } from './import-vault-modal'
import { NewEntryModal } from './new-entry-modal'
import { DeleteVaultConfirmModal } from './delete-vault-confirm-modal'
import { formatDate, getLatestCreatedAt } from './dashboard-utils'
import '../landing/landing.css'
import '../generator/generator.css'
import './dashboard.css'

export const DashboardPage = () => {
  const { locale, t, tPlural } = useI18n()
  const {
    data: items = [],
    isLoading,
    // Only when there is no list. A failed refresh keeps showing the last one.
    isLoadingError: isError,
    refetch,
  } = useQuery(vaultQueries.list())
  // The extension may have added entries meanwhile.
  useRefetchOnReturn(refetch)
  const [creating, setCreating] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [draftBody, setDraftBody] = useState('')
  const [selectedCardId, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [rows, setRows] = useState(false)
  const [descending, setDescending] = useState(true)
  const input = useRef<HTMLInputElement>(null)
  const closeDetails = () => setSelected(null)
  const {
    pendingEntry,
    isDeleting,
    error,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useDeleteVaultEntry({ selectedCardId, onCloseSelectedCard: closeDetails })
  const modalOpen = !!(
    creating ||
    generating ||
    exporting ||
    importing ||
    selectedCardId ||
    pendingEntry
  )
  const latest = getLatestCreatedAt(items)
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (modalOpen || document.querySelector('dialog[open]')) return
      const isCmdOrCtrlK =
        event.key.toLowerCase() === 'k' &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey
      const isSlash =
        event.key === '/' &&
        document.activeElement !== input.current &&
        !(
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.closest(
              'input, textarea, select, [contenteditable="true"], [contenteditable=""]',
            ))
        ) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey

      if (isCmdOrCtrlK || isSlash) {
        event.preventDefault()
        input.current?.focus()
        if (isCmdOrCtrlK) input.current?.select()
      }
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [modalOpen])

  return (
    <div className="dashboard">
      <div className="dash-width">
        <DashboardTopBar
          onExport={() => setExporting(true)}
          onImport={() => setImporting(true)}
        />
        <main>
          <section className="dashboard-hero">
            <div>
              <div className="tag">[ Vault_01 ]</div>
              <h1>{t('dashboard.title')}</h1>
              <div className="metrics">
                <LockKeyhole />
                <span>
                  {isLoading
                    ? t('dashboard.loadingEntries')
                    : isError
                      ? t('dashboard.vaultUnavailable')
                      : tPlural('dashboard.encryptedCount', items.length)}
                </span>
                {latest && (
                  <span className="last">
                    {t('dashboard.lastAdded', {
                      date: formatDate(latest, locale),
                    })}
                  </span>
                )}
              </div>
            </div>
            <div className="visual">
              <VaultArt
                animate={animateLayers}
                paused={modalOpen}
                className="layer-scene"
              />
              <div className="corners" aria-hidden="true">
                <b />
                <b />
                <b />
                <b />
              </div>
            </div>
          </section>
          <VaultToolbar
            input={input}
            query={query}
            setQuery={setQuery}
            rows={rows}
            setRows={setRows}
            descending={descending}
            setDescending={setDescending}
            showShortcut
            onGenerate={() => setGenerating(true)}
            onCreate={() => {
              setDraftBody('')
              setCreating(true)
            }}
          />
          {isError ? (
            <div className="empty">
              <h2>{t('dashboard.loadError')}</h2>
              <button className="ghost" onClick={() => void refetch()}>
                {t('common.retry')}
              </button>
            </div>
          ) : (
            <DashboardVaultContent
              items={items}
              isLoading={isLoading}
              query={query}
              selectedTag={selectedTag}
              onSelectTag={setSelectedTag}
              rows={rows}
              descending={descending}
              onReset={() => {
                if (items.length) {
                  setQuery('')
                  setSelectedTag(null)
                  input.current?.focus()
                } else setCreating(true)
              }}
              selectedCardId={selectedCardId}
              onOpenCard={setSelected}
              onCloseCard={closeDetails}
              onRequestDelete={requestDelete}
              deletingId={isDeleting ? (pendingEntry?.id ?? null) : null}
            />
          )}
        </main>
        <DashboardFooterMetrics />
        {generating && (
          <GeneratorDialog
            onClose={() => setGenerating(false)}
            onSave={(password) => {
              setDraftBody(password)
              setGenerating(false)
              setCreating(true)
            }}
          />
        )}
        {creating && (
          <NewEntryModal
            initialBody={draftBody}
            onClose={() => setCreating(false)}
            onCreated={() => {
              setQuery('')
              setSelectedTag(null)
              setDescending(true)
              setCreating(false)
            }}
          />
        )}
        {pendingEntry && (
          <DeleteVaultConfirmModal
            entry={pendingEntry}
            isDeleting={isDeleting}
            error={error}
            onCancel={cancelDelete}
            onConfirm={confirmDelete}
          />
        )}
        {exporting && (
          <ExportVaultModal
            itemCount={items.length}
            onClose={() => setExporting(false)}
          />
        )}
        {importing && <ImportVaultModal onClose={() => setImporting(false)} />}
      </div>
    </div>
  )
}
