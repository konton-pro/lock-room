import { ShieldCheck, Smartphone } from 'lucide-react'
import { AuthField } from '@/components/auth/auth-field'
import { PinCodeInput } from '@/components/auth/pin-code-input'
import { TwoFactorCodeField } from '@/components/auth/two-factor-code-field'
import { QrCode } from '@/components/ui/qr-code'
import { useTwoFactor } from '@/hooks/use-two-factor'
import { useI18n } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { OTP_LENGTH } from '@/lib/two-factor'
import { BackupCodes } from './backup-codes'
import { SecurityRow } from './security-row'

const submitKeys = {
  password: 'twoFactor.continue',
  scan: 'twoFactor.enableSubmit',
  replace: 'twoFactor.replaceSubmit',
  disable: 'twoFactor.disableSubmit',
} as const satisfies Record<string, TranslationKey>

export function TwoFactorPanel() {
  const { t, tPlural } = useI18n()
  const twoFactor = useTwoFactor()
  const { phase, enabled, busy, code, setup, shakeKey } = twoFactor
  const invalid = twoFactor.error !== null

  return (
    <SecurityRow
      icon={Smartphone}
      title={t('twoFactor.title')}
      enabled={twoFactor.ready ? enabled : undefined}
      description={t(
        twoFactor.supported
          ? 'twoFactor.description'
          : 'twoFactor.upgradeFirst',
      )}
      note={
        enabled && phase !== 'codes'
          ? tPlural('twoFactor.codesLeft', twoFactor.backupCodesLeft)
          : undefined
      }
      action={
        phase === 'idle' &&
        twoFactor.ready &&
        (enabled ? (
          <>
            <button
              type="button"
              className="ghost"
              onClick={() => twoFactor.open('replace')}
            >
              {t('twoFactor.replaceBtn')}
            </button>
            <button
              type="button"
              className="ghost pin-remove"
              onClick={() => twoFactor.open('disable')}
            >
              {t('twoFactor.disableBtn')}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="primary"
            onClick={() => twoFactor.open('password')}
          >
            {t('twoFactor.setupBtn')}
          </button>
        ))
      }
    >
      {twoFactor.failed && phase === 'idle' && (
        <>
          <p className="auth-error" role="alert">
            {t('twoFactor.error.status')}
          </p>
          <div className="pin-actions">
            <button type="button" className="ghost" onClick={twoFactor.retry}>
              {t('common.retry')}
            </button>
          </div>
        </>
      )}
      {twoFactor.noticeKey && (
        <p className="pin-notice" role="status">
          <ShieldCheck size={14} aria-hidden="true" />
          {t(twoFactor.noticeKey)}
        </p>
      )}

      {phase === 'codes' && (
        <BackupCodes
          codes={twoFactor.backupCodes}
          onDone={() => twoFactor.open('idle')}
        />
      )}

      {phase !== 'idle' && phase !== 'codes' && (
        <form
          className="security-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (busy) return
            void (phase === 'password'
              ? twoFactor.submitPassword()
              : twoFactor.submitCode())
          }}
        >
          {phase === 'password' && (
            <>
              <p>{t('twoFactor.setupNote')}</p>
              <AuthField
                id="twoFactorPassword"
                label={t('login.passwordLabel')}
                placeholder={t('login.passwordPlaceholder')}
                value={twoFactor.password}
                onChange={twoFactor.setPassword}
                onBlur={() => undefined}
                autoFocus
              />
            </>
          )}
          {phase === 'scan' && setup && (
            <div className="two-factor-setup">
              <QrCode value={setup.uri} label={t('twoFactor.qrAria')} />
              <div>
                <p>{t('twoFactor.scanIntro')}</p>
                <p>{t('twoFactor.manualIntro')}</p>
                <code>{setup.secret.match(/.{1,4}/g)?.join(' ')}</code>
              </div>
            </div>
          )}
          {phase === 'scan' && (
            <PinCodeInput
              id="two-factor-code"
              label={t('twoFactor.codeLabel')}
              value={code}
              onChange={twoFactor.setCode}
              codeLength={OTP_LENGTH}
              autoFocus
              compact
              invalid={invalid}
              shakeKey={shakeKey}
            />
          )}
          {(phase === 'replace' || phase === 'disable') && (
            <>
              <p>
                {t(
                  phase === 'replace'
                    ? 'twoFactor.replaceIntro'
                    : 'twoFactor.disableIntro',
                )}
              </p>
              <TwoFactorCodeField
                value={code}
                onChange={twoFactor.setCode}
                invalid={invalid}
                shakeKey={shakeKey}
                compact
              />
            </>
          )}
          {twoFactor.error && (
            <p className="auth-error" role="alert">
              {t(twoFactor.error.key, twoFactor.error.params)}
            </p>
          )}
          <div className="pin-actions">
            <button
              type="button"
              className="ghost"
              disabled={busy}
              onClick={() => twoFactor.open('idle')}
            >
              {t('common.cancel')}
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? t('common.processing') : t(submitKeys[phase])}
            </button>
          </div>
        </form>
      )}
    </SecurityRow>
  )
}
