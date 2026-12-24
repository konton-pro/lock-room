import { useI18n } from '@/lib/i18n'
import './language-toggle.css'

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n()

  return (
    <div
      className={compact ? 'lang-toggle lang-toggle--compact' : 'lang-toggle'}
      role="group"
      aria-label={t('lang.label')}
    >
      <button
        type="button"
        className={locale === 'pt-BR' ? 'active' : undefined}
        aria-pressed={locale === 'pt-BR'}
        aria-label={t('lang.switchToPtBR')}
        onClick={() => setLocale('pt-BR')}
      >
        {t('lang.ptBR')}
      </button>
      <button
        type="button"
        className={locale === 'en' ? 'active' : undefined}
        aria-pressed={locale === 'en'}
        aria-label={t('lang.switchToEn')}
        onClick={() => setLocale('en')}
      >
        {t('lang.en')}
      </button>
    </div>
  )
}
