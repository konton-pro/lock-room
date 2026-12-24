import type { RefObject } from 'react'
import {
  ArrowDownWideNarrow,
  Dices,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'

type Props = {
  input: RefObject<HTMLInputElement | null>
  query: string
  setQuery: (query: string) => void
  descending: boolean
  setDescending: (descending: boolean) => void
  rows: boolean
  setRows: (rows: boolean) => void
  onGenerate: () => void
  onCreate: () => void
  showShortcut?: boolean
}
export function VaultToolbar({
  input,
  query,
  setQuery,
  descending,
  setDescending,
  rows,
  setRows,
  onGenerate,
  onCreate,
  showShortcut,
}: Props) {
  const { t } = useI18n()
  const order = descending ? t('toolbar.newestFirst') : t('toolbar.oldestFirst')
  return (
    <section className="bar" aria-label={t('toolbar.aria')}>
      <label className="vault-search">
        <Search />
        <input
          ref={input}
          type="search"
          placeholder={t('toolbar.searchPlaceholder')}
          aria-label={t('toolbar.searchPlaceholder')}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query) {
              event.preventDefault()
              setQuery('')
            }
          }}
        />
        {showShortcut && <kbd>/</kbd>}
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
          const name = list ? t('toolbar.listView') : t('toolbar.gridView')
          return (
            <button
              key={list ? 'list' : 'grid'}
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
        aria-label={t('toolbar.generateAria')}
        title={t('toolbar.generateAria')}
        onClick={onGenerate}
      >
        <Dices />
        <span>{t('toolbar.generate')}</span>
      </button>
      <button className="primary add-entry" onClick={onCreate}>
        <Plus />
        {t('toolbar.newEntry')}
      </button>
    </section>
  )
}
