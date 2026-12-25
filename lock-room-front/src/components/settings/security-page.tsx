import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, ClipboardCheck, Clock } from 'lucide-react'
import { DashboardTopBar } from '@/components/dashboard/dashboard-topbar'
import { DashboardFooterMetrics } from '@/components/dashboard/dashboard-footer-metrics'
import { Install } from '@/components/install'
import { VaultArt } from '@/components/landing/vault-art'
import { RecoveryKeyModal } from '@/components/register/recovery-key-modal'
import { ExtensionPanel } from './extension-panel'
import { PasswordPanel } from './password-panel'
import { PinSettingsPanel } from './pin-settings-panel'
import { SecurityRow, SecuritySection } from './security-row'
import { TwoFactorPanel } from './two-factor-panel'
import { usePasswordChange } from '@/hooks/use-password-change'
import {
  AUTO_LOCK_OPTIONS,
  formatAutoLockOption,
  isAutoLockMinutes,
  loadAutoLockMinutes,
  saveAutoLockMinutes,
} from '@/lib/auto-lock'
import type { AutoLockMinutes } from '@/lib/auto-lock'
import { CLIPBOARD_CLEAR_DELAY_MS } from '@/lib/clipboard-clear'
import { useI18n } from '@/lib/i18n'
import '../landing/landing.css'
import '../dashboard/dashboard.css'
import '../auth/auth.css'
import './security.css'

export function SecurityPage() {
  const { locale, t } = useI18n()
  const change = usePasswordChange()
  const { generatedKey, confirm, cancel, locked } = change
  const [autoLockMinutes, setAutoLockMinutes] = useState<AutoLockMinutes>(() =>
    loadAutoLockMinutes(),
  )

  const updateAutoLock = (rawValue: string) => {
    const parsed = Number(rawValue)
    if (!isAutoLockMinutes(parsed)) return
    setAutoLockMinutes(parsed)
    saveAutoLockMinutes(parsed)
  }
  return (
    <div className="dashboard security-page">
      <div className="dash-width">
        <div inert={locked}>
          <DashboardTopBar />
        </div>
        <div inert={locked}>
          <Link to="/dashboard" className="site-link back">
            <ArrowLeft size={18} /> {t('common.backToVault')}
          </Link>
        </div>
        <main>
          <div className="security-hero">
            <div>
              <div className="tag">[ {t('topbar.settings')} ]</div>
              <h1>{t('security.title')}</h1>
              <p>{t('security.intro')}</p>
            </div>
            <div className="key-scene">
              <VaultArt shape="key" paused={locked} />
            </div>
          </div>
          <SecuritySection
            title={t('security.accountTitle')}
            description={t('security.accountDesc')}
          >
            <PasswordPanel change={change} />
            <div className="security-rows" inert={locked}>
              <TwoFactorPanel />
              <ExtensionPanel />
            </div>
          </SecuritySection>
          <div inert={locked}>
            <SecuritySection
              title={t('security.browserTitle')}
              description={t('security.browserDesc')}
            >
              <PinSettingsPanel />
              <SecurityRow
                icon={Clock}
                title={t('security.autoLockLabel')}
                description={t('security.autoLockDesc')}
                action={
                  <select
                    aria-label={t('security.autoLockLabel')}
                    value={autoLockMinutes}
                    onChange={(event) => updateAutoLock(event.target.value)}
                  >
                    {AUTO_LOCK_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {formatAutoLockOption(option, locale)}
                      </option>
                    ))}
                  </select>
                }
              />
              <SecurityRow
                icon={ClipboardCheck}
                title={t('security.clipboardLabel')}
                description={t('security.clipboardDesc')}
                action={
                  <span className="security-value">
                    {t('security.clipboardValue', {
                      seconds: Math.round(CLIPBOARD_CLEAR_DELAY_MS / 1000),
                    })}
                  </span>
                }
              />
              <Install placement="settings" />
            </SecuritySection>
          </div>
        </main>
        <DashboardFooterMetrics />
      </div>
      {generatedKey && (
        <div className="landing auth-page key-prompt">
          <RecoveryKeyModal
            recoveryKey={generatedKey}
            onAcknowledged={() => void confirm()}
            action={t('security.confirmRecoveryAction')}
            replacing
            onCancel={cancel}
          />
        </div>
      )}
    </div>
  )
}
