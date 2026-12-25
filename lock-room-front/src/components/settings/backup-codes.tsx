import { useEffect, useState } from 'react'
import {
  CLIPBOARD_CLEAR_DELAY_MS,
  copySecretToClipboard,
} from '@/lib/clipboard-clear'
import { useI18n } from '@/lib/i18n'

export function BackupCodes({
  codes,
  onDone,
}: {
  codes: string[]
  onDone: () => void
}) {
  const { t } = useI18n()
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )

  useEffect(() => {
    if (copyStatus !== 'copied') return
    const timer = window.setTimeout(
      () => setCopyStatus('idle'),
      CLIPBOARD_CLEAR_DELAY_MS,
    )
    return () => window.clearTimeout(timer)
  }, [copyStatus])

  const copy = () =>
    copySecretToClipboard(codes.join('\n')).then(
      () => setCopyStatus('copied'),
      () => setCopyStatus('failed'),
    )

  const download = () => {
    const file = new Blob(
      [t('twoFactor.codesFile', { codes: codes.join('\n') })],
      { type: 'text/plain;charset=utf-8' },
    )
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'lock-room-backup-codes.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <div className="two-factor-codes">
      <p role="status">
        <strong>{t('twoFactor.codesTitle')}</strong> {t('twoFactor.codesIntro')}
      </p>
      <ul aria-label={t('twoFactor.codesAria')}>
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      {copyStatus === 'copied' && (
        <p role="status">
          {t('twoFactor.copiedHint', {
            seconds: CLIPBOARD_CLEAR_DELAY_MS / 1000,
          })}
        </p>
      )}
      {copyStatus === 'failed' && (
        <p className="auth-error" role="alert">
          {t('twoFactor.copyFailed')}
        </p>
      )}
      <div className="pin-actions">
        <button
          type="button"
          className="ghost"
          aria-live="polite"
          onClick={() => void copy()}
        >
          {copyStatus === 'copied'
            ? t('common.copied')
            : t('twoFactor.copyCodes')}
        </button>
        <button type="button" className="ghost" onClick={download}>
          {t('recoveryModal.download')}
        </button>
        <button type="button" className="primary" onClick={onDone}>
          {t('twoFactor.codesDone')}
        </button>
      </div>
    </div>
  )
}
