import { useState } from 'react'
import { Check, Copy, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import type { VaultIcon } from '@/lib/vault-header'
import { useUpdateIcon } from '@/hooks/use-update-icon'
import { formatDate } from './dashboard-utils'
import { EntryIcon, IconPicker } from './entry-icon'
import { VaultDialog } from './vault-dialog'

type VaultDetailModalProps = {
  isOpen: boolean
  id?: string
  icon?: VaultIcon
  onClose: () => void
  title: string | null
  body: string | null
  createdAt: string
  formattedId: string
  revealed: boolean
  onToggleReveal: () => void
  isLoading: boolean
  isDecryptFailed: boolean
  copied: boolean
  copying?: boolean
  onCopy: () => Promise<void>
  onRequestDelete: () => void
  onEdit?: () => void
  isDeleting: boolean
}

function EditIcon({
  id,
  icon,
  title,
  onClose,
}: {
  id: string
  icon: VaultIcon
  title: string
  onClose: () => void
}) {
  const [choice, setChoice] = useState(icon)
  const update = useUpdateIcon(id, onClose)
  return (
    <VaultDialog
      title="Change icon."
      tag="Vault_01"
      onClose={onClose}
      busy={update.isPending}
    >
      <p>{title}</p>
      <fieldset disabled={update.isPending}>
        <IconPicker title={title} icon={choice} onChange={setChoice} />
        {update.isError && (
          <p role="alert">Couldn’t save this icon. Try again.</p>
        )}
        <div className="bottom">
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={choice === icon}
            onClick={() => update.mutate({ title, icon: choice })}
          >
            {update.isPending ? 'Saving…' : 'Save icon'}
          </button>
        </div>
      </fieldset>
    </VaultDialog>
  )
}

export function VaultDetailModal({
  isOpen,
  id,
  icon = 'auto',
  onClose,
  title,
  body,
  createdAt,
  formattedId,
  revealed,
  onToggleReveal,
  isLoading,
  isDecryptFailed,
  copied,
  copying,
  onCopy,
  onRequestDelete,
  onEdit,
  isDeleting,
}: VaultDetailModalProps) {
  const [editing, setEditing] = useState(false)
  if (!isOpen) return null
  return (
    <>
      <VaultDialog
        tag={formattedId}
        title={title ?? 'Unavailable title'}
        onClose={onClose}
      >
        <div className="detail-meta">
          <p>Created {formatDate(createdAt)}</p>
          {id && title && (
            <button
              className="edit-icon"
              aria-label="Change icon"
              title="Change icon"
              onClick={() => setEditing(true)}
            >
              <EntryIcon title={title} icon={icon} />
              <Pencil size={14} />
            </button>
          )}
        </div>
        <pre>
          {!revealed ? (
            <span className="mask" aria-label="Content hidden">
              ••••••••••••
            </span>
          ) : isLoading ? (
            'Loading…'
          ) : isDecryptFailed ? (
            'Content unavailable'
          ) : (
            body
          )}
        </pre>
        <div className="bottom">
          <button
            className="ghost"
            title="Delete entry"
            aria-label={isDeleting ? '[ DELETING ]' : '[ DELETE_ENTRY ]'}
            disabled={isDeleting}
            onClick={onRequestDelete}
          >
            <Trash2 />
          </button>
          {onEdit && title && (
            <button
              className="ghost"
              title="Edit entry"
              aria-label="Edit entry"
              onClick={onEdit}
            >
              <Pencil />
            </button>
          )}
          <button className="ghost" onClick={onToggleReveal}>
            {revealed ? <EyeOff /> : <Eye />}
            {revealed ? 'Hide' : 'Reveal'}
          </button>
          <button
            className="primary"
            disabled={copying}
            onClick={() => void onCopy()}
          >
            {copied ? <Check /> : <Copy />}
            {copying ? 'Copying' : copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </VaultDialog>
      {editing && id && title && (
        <EditIcon
          id={id}
          title={title}
          icon={icon}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}
