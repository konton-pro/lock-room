import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowDownWideNarrow,
  Dices,
  LayoutGrid,
  List,
  LockKeyhole,
  Plus,
  Search,
} from 'lucide-react'
import { vaultQueries } from '@/queries/vault'
import { VaultArt } from '@/components/landing/vault-art'
import { useDeleteVaultEntry } from '@/hooks/use-delete-vault-entry'
import { animateLayers } from './vault-layers'
import { DashboardTopBar } from './dashboard-topbar'
import { DashboardVaultContent } from './dashboard-vault-content'
import { DashboardFooterMetrics } from './dashboard-footer-metrics'
import { GeneratorDialog } from './generator-dialog'
import { NewEntryModal } from './new-entry-modal'
import { DeleteVaultConfirmModal } from './delete-vault-confirm-modal'
import { formatDate, getLatestCreatedAt } from './dashboard-utils'
import '../landing/landing.css'
import '../generator/generator.css'
import './dashboard.css'

export const DashboardPage = () => {
  const {
    data: items = [],
    isLoading,
    isError,
    refetch,
  } = useQuery(vaultQueries.list())
  const [creating, setCreating] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [draftBody, setDraftBody] = useState('')
  const [selectedCardId, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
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
    selectedCardId ||
    pendingEntry
  )
  const latest = getLatestCreatedAt(items)
  const order = descending ? 'Newest first' : 'Oldest first'
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        !modalOpen &&
        document.activeElement !== input.current &&
        !(event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, [contenteditable="true"]')) &&
        !document.querySelector('dialog[open]') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [modalOpen])

  return (
    <div className="dashboard">
      <div className="dash-width">
        <DashboardTopBar />
        <main>
          <section className="dashboard-hero">
            <div>
              <div className="tag">[ Vault_01 ]</div>
              <h1>Your vault.</h1>
              <div className="metrics">
                <LockKeyhole />
                <span>
                  {isLoading
                    ? 'Loading entries…'
                    : isError
                      ? 'Vault unavailable'
                      : items.length +
                        ' encrypted ' +
                        (items.length === 1 ? 'entry' : 'entries')}
                </span>
                {latest && (
                  <span className="last">Last added {formatDate(latest)}</span>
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
          <section className="bar" aria-label="Vault tools">
            <label className="vault-search">
              <Search />
              <input
                ref={input}
                type="search"
                placeholder="Search entries"
                aria-label="Search entries"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <kbd>/</kbd>
            </label>
            <button
              className="sort-order"
              aria-label={order}
              title={order}
              onClick={() => setDescending(!descending)}
            >
              <ArrowDownWideNarrow
                style={{ transform: descending ? undefined : 'scaleY(-1)' }}
              />
              <span>{order}</span>
            </button>
            <div className="switch">
              {[false, true].map((list) => {
                const name = list ? 'List view' : 'Grid view'
                return (
                  <button
                    key={name}
                    aria-label={name}
                    title={name}
                    aria-pressed={rows === list}
                    onClick={() => setRows(list)}
                  >
                    {list ? <List /> : <LayoutGrid />}
                  </button>
                )
              })}
            </div>
            <button
              className="ghost generate"
              aria-label="Generate a password"
              title="Generate a password"
              onClick={() => setGenerating(true)}
            >
              <Dices />
              <span>Generate</span>
            </button>
            <button
              className="primary add-entry"
              onClick={() => {
                setDraftBody('')
                setCreating(true)
              }}
            >
              <Plus />
              New entry
            </button>
          </section>
          {isError ? (
            <div className="empty">
              <h2>Couldn’t load entries.</h2>
              <button className="ghost" onClick={() => void refetch()}>
                Retry
              </button>
            </div>
          ) : (
            <DashboardVaultContent
              items={items}
              isLoading={isLoading}
              query={query}
              rows={rows}
              descending={descending}
              onReset={() => {
                if (items.length) {
                  setQuery('')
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
      </div>
    </div>
  )
}
