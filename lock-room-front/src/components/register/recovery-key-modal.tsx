import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { formatRecoveryKey } from '@/lib/crypto/recovery-crypto'

export function RecoveryKeyModal({
  recoveryKey,
  onAcknowledged,
  action = 'Continue to login',
  replacing = false,
  onCancel,
}: {
  recoveryKey: string
  onAcknowledged: () => void
  action?: string
  replacing?: boolean
  onCancel?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  const formatted = formatRecoveryKey(recoveryKey)

  useEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    return () => modal?.close()
  }, [])

  useEffect(() => {
    if (copyStatus !== 'copied') return
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2000)
    return () => window.clearTimeout(timer)
  }, [copyStatus])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(recoveryKey)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  const download = () => {
    const file = new Blob(
      [
        `LOCK-ROOM RECOVERY KEY\n\n${formatted}\n\nStore this file in a safe place. Do not share it with anyone.`,
      ],
      { type: 'text/plain' },
    )
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'lock-room-recovery-key.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <dialog
      className="recovery-dialog"
      ref={dialog}
      aria-labelledby="recovery-title"
      aria-describedby="recovery-description"
      onCancel={(e) => e.preventDefault()}
    >
      <p className="auth-label">[ Recovery key ]</p>
      <h2 id="recovery-title">
        {replacing ? 'Save your new key.' : 'Save your key.'}
      </h2>
      <p className="auth-intro" id="recovery-description">
        {replacing
          ? 'This key replaces your current recovery key only if the password change succeeds. Keep both until you see confirmation.'
          : 'Use this key to recover your vault if you forget your master password.'}{' '}
        Save it somewhere safe. You won’t see it again.
      </p>
      <code className="recovery-code" dir="ltr">
        {formatted}
      </code>
      <div className="recovery-tools flex gap-3">
        <button
          className="site-button"
          type="button"
          onClick={copy}
          aria-live="polite"
        >
          {copyStatus === 'copied' ? 'Copied' : 'Copy key'}
        </button>
        <button className="site-button" type="button" onClick={download}>
          Download
        </button>
      </div>
      {copyStatus === 'failed' && (
        <p role="alert" className="auth-error">
          Copy failed. Select the key manually or download it.
        </p>
      )}
      <label className="recovery-confirm flex items-center gap-3">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I’ve saved my recovery key.
      </label>
      <button
        className="site-button primary"
        type="button"
        disabled={!confirmed}
        onClick={onAcknowledged}
      >
        {action} <ArrowRight size={20} />
      </button>
      {onCancel && (
        <button className="cancel-change" type="button" onClick={onCancel}>
          Cancel password change
        </button>
      )}
    </dialog>
  )
}
