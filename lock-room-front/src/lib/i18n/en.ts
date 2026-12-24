export const en = {
  // Language switcher
  'lang.label': 'Language',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Common actions & labels
  'common.copy': 'Copy',
  'common.copied': 'Copied',

  // Dashboard top bar & hero
  'dashboard.encryptedCount.one': '{count} encrypted entry',
  'dashboard.encryptedCount.other': '{count} encrypted entries',

  // Vault card & detail modal
  'detail.copiedBanner': 'Copied {label} · clears in {seconds}s',

  // Export & Import modals
  'transfer.importWillSkip.one': '{count} invalid row will be skipped',
  'transfer.importWillSkip.other': '{count} invalid rows will be skipped',

  // Generator
  'generator.dialogTag': 'Generator',
  'generator.dialogTitle': 'Generate a password.',
  'generator.dialogIntro':
    'Created in your browser. Nothing is sent or stored.',
  'generator.saveAsEntry': 'Save as entry',
  'generator.inlineButton': 'Password generator',
  'generator.usePassword': 'Use password',
  'generator.outputAria': 'Generated password',
  'generator.refreshAria': 'Generate another password',
  'generator.refreshTitle': 'Generate another',
  'generator.captionPrefix': 'Generated ',
  'generator.captionMain': 'Password',
  'generator.copyFailed':
    'Could not copy. Select the password and copy it manually.',
  'generator.copiedStatus': 'Password copied to the clipboard',
  'generator.length': 'Length',
  'generator.decreaseLength': 'Decrease length',
  'generator.increaseLength': 'Increase length',
  'generator.lengthAria': 'Password length',
  'generator.charTypesAria': 'Character types',
  'generator.lowercase': 'Lowercase',
  'generator.uppercase': 'Uppercase',
  'generator.numbers': 'Numbers',
  'generator.symbols': 'Symbols',
  'generator.strength.Weak': 'Weak',
  'generator.strength.Fair': 'Fair',
  'generator.strength.Good': 'Good',
  'generator.strength.Strong': 'Strong',
  'generator.strengthAria': 'Strength {label}, {bits} bits',

  // Landing page
  'landing.hero.label': 'Zero-knowledge password vault',

  'landing.gen.tag': 'Password generator',
  'landing.gen.title': 'Generate a password.',
  'landing.gen.intro1': 'Your browser generates the password locally.',
  'landing.gen.intro2': 'Lock Room never sends or saves it.',
} as const

export type TranslationKey = keyof typeof en
