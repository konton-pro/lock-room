import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

type Props = {
  tag: string
  title: string
  onClose: () => void
  busy?: boolean
  children: ReactNode
}
export function VaultDialog({ tag, title, onClose, busy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current!
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.open = true
    return () => {
      if (typeof dialog.close === 'function') dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(event) => {
        if (busy || event.target !== event.currentTarget) return
        const { left, top, bottom, right } =
          event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          onClose()
      }}
    >
      <div className="tag">[ {tag} ]</div>
      <h2 id={heading}>{title}</h2>
      <button
        className="close"
        disabled={busy}
        aria-label="Close"
        onClick={onClose}
      >
        <X />
      </button>
      {children}
    </dialog>
  )
}
