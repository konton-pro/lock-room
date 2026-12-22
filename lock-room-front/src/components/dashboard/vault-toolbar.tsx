import type { RefObject } from 'react'
import {
  ArrowDownWideNarrow,
  Dices,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react'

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
  const order = descending ? 'Newest first' : 'Oldest first'
  return (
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
        onClick={onGenerate}
      >
        <Dices />
        <span>Generate</span>
      </button>
      <button className="primary add-entry" onClick={onCreate}>
        <Plus />
        New entry
      </button>
    </section>
  )
}
