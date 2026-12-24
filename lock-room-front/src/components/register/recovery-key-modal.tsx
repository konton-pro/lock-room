import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { formatRecoveryKey } from '@/lib/crypto/recovery-crypto'
import { useI18n } from '@/lib/i18n'

export function RecoveryKeyModal({
  recoveryKey,
  onAcknowledged,
  action,
  replacing = false,
  onCancel,
}: {
  recoveryKey: string
  onAcknowledged: () => void
  action?: string
  replacing?: boolean
  onCancel?: () => void
}) {
  const { t } = useI18n()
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
      [t('recoveryModal.fileContent', { key: formatted })],
      { type: 'text/plain;charset=utf-8' },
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
      <p className="auth-label">[ {t('recoveryModal.tag')} ]</p>
      <h2 id="recovery-title">
        {replacing ? t('recoveryModal.titleNew') : t('recoveryModal.title')}
      </h2>
      <p className="auth-intro" id="recovery-description">
        {replacing
          ? t('recoveryModal.introReplace')
          : t('recoveryModal.introInitial')}{' '}
        {t('recoveryModal.introWarning')}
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
          {copyStatus === 'copied'
            ? t('common.copied')
            : t('recoveryModal.copyKey')}
        </button>
        <button className="site-button" type="button" onClick={download}>
          {t('recoveryModal.download')}
        </button>
      </div>
      {copyStatus === 'failed' && (
        <p role="alert" className="auth-error">
          {t('recoveryModal.copyFailed')}
        </p>
      )}
      <label className="recovery-confirm flex items-center gap-3">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        {t('recoveryModal.confirmCheckbox')}
      </label>
      <button
        className="site-button primary"
        type="button"
        disabled={!confirmed}
        onClick={onAcknowledged}
      >
        {action ?? t('recoveryModal.defaultAction')} <ArrowRight size={20} />
      </button>
      {onCancel && (
        <button className="cancel-change" type="button" onClick={onCancel}>
          {t('recoveryModal.cancelChange')}
        </button>
      )}
    </dialog>
  )
}
