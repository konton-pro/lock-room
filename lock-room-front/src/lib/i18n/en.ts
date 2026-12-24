export const en = {
  // Language switcher
  'lang.label': 'Language',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Dashboard top bar & hero
  'dashboard.encryptedCount.one': '{count} encrypted entry',
  'dashboard.encryptedCount.other': '{count} encrypted entries',

  // Vault card & detail modal
  'detail.copiedBanner': 'Copied {label} · clears in {seconds}s',

  // Export & Import modals
  'transfer.importWillSkip.one': '{count} invalid row will be skipped',
  'transfer.importWillSkip.other': '{count} invalid rows will be skipped',

  // Landing page
  'landing.hero.label': 'Zero-knowledge password vault',
} as const

export type TranslationKey = keyof typeof en
