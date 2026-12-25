import { useState } from 'react'
import { AuthField } from './auth-field'
import { PinCodeInput } from './pin-code-input'
import { useI18n } from '@/lib/i18n'
import { OTP_LENGTH } from '@/lib/two-factor'

/** Authenticator code by default, with a switch to a backup code. */
export function TwoFactorCodeField({
  value,
  onChange,
  onBackupChange,
  invalid,
  shakeKey,
  compact,
}: {
  value: string
  onChange: (value: string) => void
  onBackupChange?: (backup: boolean) => void
  invalid: boolean
  shakeKey: number
  compact?: boolean
}) {
  const { t } = useI18n()
  const [backup, setBackup] = useState(false)

  return (
    <div className="two-factor-field">
      {backup ? (
        <AuthField
          id="backupCode"
          label={t('twoFactor.backupCodeLabel')}
          placeholder="XXXXX-XXXXX"
          value={value}
          onChange={onChange}
          onBlur={() => undefined}
        />
      ) : (
        <PinCodeInput
          id="two-factor-code"
          label={t('twoFactor.codeLabel')}
          value={value}
          onChange={onChange}
          codeLength={OTP_LENGTH}
          autoFocus
          compact={compact}
          invalid={invalid}
          shakeKey={shakeKey}
        />
      )}
      <button
        type="button"
        className="two-factor-switch"
        onClick={() => {
          setBackup(!backup)
          onBackupChange?.(!backup)
          onChange('')
        }}
      >
        {backup ? t('twoFactor.useApp') : t('twoFactor.useBackupCode')}
      </button>
    </div>
  )
}
