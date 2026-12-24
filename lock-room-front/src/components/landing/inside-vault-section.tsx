import { useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { VaultToolbar } from '@/components/dashboard/vault-toolbar'
import { VaultEntries } from '@/components/dashboard/vault-entries'
import { VaultCardView } from '@/components/dashboard/vault-card-view'
import { VaultDialog } from '@/components/dashboard/vault-dialog'
import { EntryDialog } from '@/components/dashboard/entry-dialog'
import { ExportVaultModal } from '@/components/dashboard/export-vault-modal'
import { ImportVaultModal } from '@/components/dashboard/import-vault-modal'
import type { EntryDraft } from '@/components/dashboard/entry-dialog'
import { getVaultBodyCopyValue } from '@/lib/vault-body'
import { normalizeTags } from '@/lib/vault-header'
import {
  createExportFilename,
  serializeVaultExport,
} from '@/lib/vault-transfer'
import { GeneratorPanel } from '@/components/generator/generator-panel'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { SectionIndex } from './site-elements'
import '../generator/generator.css'
import '../dashboard/dashboard.css'

type Sample = EntryDraft & {
  cuid: string
  createdAt: string
  titleKey?: TranslationKey
  bodyKey?: TranslationKey
}

const samples: Sample[] = [
  {
    cuid: '8F21',
    title: 'GitHub',
    icon: 'auto',
    favorite: false,
    tags: [],
    body: 'demo-fox!42',
    createdAt: '2025-06-18T10:00:00',
  },
  {
    cuid: '205A',
    title: 'Studio Wi-Fi',
    icon: 'auto',
    favorite: false,
    tags: [],
    body: 'maple-river-42',
    createdAt: '2025-06-16T10:00:00',
  },
  {
    cuid: '61BC',
    title: '',
    titleKey: 'landing.demo.sample.stripe.title',
    icon: 'auto',
    favorite: false,
    tags: [],
    body: 'demo_key_8317',
    createdAt: '2025-06-11T10:00:00',
  },
  {
    cuid: '3E76',
    title: 'Figma',
    icon: 'auto',
    favorite: false,
    tags: [],
    body: 'sample-lime-35',
    createdAt: '2025-06-08T10:00:00',
  },
  {
    cuid: '41D7',
    title: '',
    titleKey: 'landing.demo.sample.codes.title',
    icon: 'key',
    favorite: false,
    tags: [],
    body: '',
    bodyKey: 'landing.demo.sample.codes.body',
    createdAt: '2025-06-05T10:00:00',
  },
  {
    cuid: '5CF0',
    title: '',
    titleKey: 'landing.demo.sample.note.title',
    icon: 'auto',
    favorite: false,
    tags: [],
    body: '',
    bodyKey: 'landing.demo.sample.note.body',
    createdAt: '2025-06-02T10:00:00',
  },
]

type Panel =
  | { kind: 'generate' }
  | { kind: 'create'; body?: string }
  | { kind: 'edit' | 'delete'; entry: Sample }
  | { kind: 'export' }
  | { kind: 'import' }

function SampleCard({
  entry,
  onAction,
  onToggleFavorite,
  onUpdateTags,
  selectedTag,
  onSelectTag,
  availableTags,
}: {
  entry: Sample
  onAction: (panel: Panel) => void
  onToggleFavorite: () => void
  onUpdateTags: (tags: string[]) => void
  selectedTag: string | null
  onSelectTag: (tag: string) => void
  availableTags: string[]
}) {
  const [open, setOpen] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [copying, setCopying] = useState(false)
  useEffect(() => {
    if (feedback === 'idle') return
    const timer = setTimeout(() => setFeedback('idle'), 1800)
    return () => clearTimeout(timer)
  }, [feedback])
  const copy = async () => {
    setCopying(true)
    try {
      await navigator.clipboard.writeText(getVaultBodyCopyValue(entry.body))
      setFeedback('copied')
    } catch {
      setFeedback('failed')
    } finally {
      setCopying(false)
    }
  }
  const action = (kind: 'edit' | 'delete') => {
    setOpen(false)
    setRevealed(false)
    onAction({ kind, entry })
  }
  return (
    <VaultCardView
      item={entry}
      header={entry}
      isSelected={open}
      onOpenDetails={() => setOpen(true)}
      onCloseDetails={() => setOpen(false)}
      onEdit={() => action('edit')}
      requestDelete={() => action('delete')}
      onToggleFavorite={onToggleFavorite}
      onUpdateTags={onUpdateTags}
      selectedTag={selectedTag}
      onSelectTag={onSelectTag}
      availableTags={availableTags}
      card={{
        title: entry.title,
        body: entry.body,
        revealed,
        toggleReveal: () => setRevealed((value) => !value),
        copy,
        copying,
        copied: feedback === 'copied',
        loadingBody: false,
        isTitleDecryptFailed: false,
        isBodyDecryptFailed: false,
      }}
      copyFailed={feedback === 'failed'}
    />
  )
}

function DemoVault({ onReset }: { onReset: () => void }) {
  const { t, tPlural } = useI18n()
  const [storedItems, setItems] = useState(samples)
  const items = storedItems.map((item) => ({
    ...item,
    title: item.titleKey ? t(item.titleKey) : item.title,
    body: item.bodyKey ? t(item.bodyKey) : item.body,
  }))
  const [query, setQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [rows, setRows] = useState(false)
  const [descending, setDescending] = useState(true)
  const [panel, setPanel] = useState<Panel | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const nextId = useRef(0)
  const close = () => setPanel(null)
  const create = () => setPanel({ kind: 'create' })
  const availableTags = normalizeTags(items.flatMap((item) => item.tags)).sort(
    (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }),
  )
  const toggleTag = (tag: string) => {
    const active =
      selectedTag !== null &&
      selectedTag.toLocaleLowerCase() === tag.toLocaleLowerCase()
    setSelectedTag(active ? null : tag)
  }
  const save = (draft: EntryDraft) => {
    if (panel?.kind === 'edit') {
      setItems(
        items.map((item) =>
          item.cuid === panel.entry.cuid
            ? { ...item, ...draft, titleKey: undefined, bodyKey: undefined }
            : item,
        ),
      )
    } else {
      const cuid = String(++nextId.current).padStart(4, '0')
      setItems([
        { ...draft, cuid, createdAt: new Date().toISOString() },
        ...items,
      ])
      setDescending(true)
    }
    setQuery('')
    setSelectedTag(null)
    close()
  }
  return (
    <div className="dashboard demo-vault">
      <div className="demo-strip">
        <span role="status">
          {t('entry.demoTag')} <span>/</span>{' '}
          {tPlural('common.entries', items.length)}
        </span>
        <div className="demo-strip-actions">
          <button type="button" onClick={() => setPanel({ kind: 'import' })}>
            <Upload />
            {t('landing.demo.import')}
          </button>
          <button type="button" onClick={() => setPanel({ kind: 'export' })}>
            <Download />
            {t('landing.demo.export')}
          </button>
          <button type="button" onClick={onReset}>
            <RotateCcw />
            {t('landing.demo.reset')}
          </button>
        </div>
      </div>
      <VaultToolbar
        input={input}
        query={query}
        setQuery={setQuery}
        descending={descending}
        setDescending={setDescending}
        rows={rows}
        setRows={setRows}
        onGenerate={() => setPanel({ kind: 'generate' })}
        onCreate={create}
      />
      <VaultEntries
        entries={items.map((item) => ({ item, header: item }))}
        query={query}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        rows={rows}
        descending={descending}
        onReset={() => {
          if (!items.length) return create()
          setQuery('')
          setSelectedTag(null)
          input.current?.focus()
        }}
      >
        {({ item }) => (
          <SampleCard
            entry={item}
            onAction={setPanel}
            selectedTag={selectedTag}
            onSelectTag={toggleTag}
            availableTags={availableTags}
            onToggleFavorite={() =>
              setItems((current) =>
                current.map((entry) =>
                  entry.cuid === item.cuid
                    ? { ...entry, favorite: !entry.favorite }
                    : entry,
                ),
              )
            }
            onUpdateTags={(tags) =>
              setItems((current) =>
                current.map((entry) =>
                  entry.cuid === item.cuid ? { ...entry, tags } : entry,
                ),
              )
            }
          />
        )}
      </VaultEntries>
      {panel?.kind === 'generate' && (
        <VaultDialog
          tag={t('entry.demoTag')}
          title={t('generator.dialogTitle')}
          onClose={close}
        >
          <GeneratorPanel
            rememberOptions={false}
            useLabel={t('landing.demo.useInDemo')}
            onUse={(body) => setPanel({ kind: 'create', body })}
          />
        </VaultDialog>
      )}
      {(panel?.kind === 'create' || panel?.kind === 'edit') && (
        <EntryDialog
          demo
          initialBody={panel.kind === 'create' ? panel.body : panel.entry.body}
          initialHeader={panel.kind === 'edit' ? panel.entry : undefined}
          suggestedTags={availableTags}
          onClose={close}
          submit={save}
        />
      )}
      {panel?.kind === 'export' && (
        <ExportVaultModal
          demo
          itemCount={items.length}
          onClose={close}
          runExportOverride={async (onProgress) => {
            onProgress({ done: items.length, total: items.length })
            const entries = items.map(
              ({ title, icon, favorite, tags, body, createdAt }) => ({
                title,
                icon,
                favorite,
                tags,
                body,
                createdAt,
              }),
            )
            return {
              entries,
              failed: [],
              json: serializeVaultExport(entries),
              filename: createExportFilename(),
            }
          }}
        />
      )}
      {panel?.kind === 'import' && (
        <ImportVaultModal
          demo
          onClose={close}
          runImportOverride={async (candidates, onProgress) => {
            const created = candidates.map((candidate) => ({
              title: candidate.title,
              icon: candidate.icon,
              favorite: candidate.favorite,
              tags: candidate.tags,
              body: candidate.body,
              cuid: String(++nextId.current).padStart(4, '0'),
              createdAt: new Date().toISOString(),
            }))
            setItems((current) => [...created, ...current])
            setQuery('')
            setSelectedTag(null)
            onProgress({
              done: candidates.length,
              total: candidates.length,
              created: candidates.length,
              failed: 0,
            })
            return { created: candidates.length, failed: [] }
          }}
        />
      )}
      {panel?.kind === 'delete' && (
        <VaultDialog
          tag={t('entry.demoTag')}
          title={t('delete.title')}
          onClose={close}
        >
          <p>{t('landing.demo.deleteConfirm', { title: panel.entry.title })}</p>
          <div className="bottom">
            <button type="button" className="ghost" onClick={close}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setItems(items.filter((item) => item.cuid !== panel.entry.cuid))
                setQuery('')
                close()
              }}
            >
              {t('delete.confirm')}
            </button>
          </div>
        </VaultDialog>
      )}
    </div>
  )
}

export function InsideVaultSection() {
  const { t } = useI18n()
  const [version, setVersion] = useState(0)
  return (
    <section
      id="demo"
      aria-labelledby="demo-heading"
      className="site-width site-section"
    >
      <div className="section-meta">
        <span>[ {t('landing.demo.tag')} ]</span>
        <SectionIndex number={3} />
      </div>
      <div className="tool-intro">
        <h2 id="demo-heading">{t('landing.demo.title')}</h2>
        <p>
          {t('landing.demo.intro1')} <br />
          {t('landing.demo.intro2')}
        </p>
      </div>
      <DemoVault key={version} onReset={() => setVersion((v) => v + 1)} />
    </section>
  )
}
