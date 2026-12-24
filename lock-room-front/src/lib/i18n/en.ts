export const en = {
  // Language switcher
  'lang.label': 'Language',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Common actions & labels
  'common.cancel': 'Cancel',
  'common.done': 'Done',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.entries.one': '{count} entry',
  'common.entries.other': '{count} entries',

  // Dashboard top bar & hero
  'dashboard.encryptedCount.one': '{count} encrypted entry',
  'dashboard.encryptedCount.other': '{count} encrypted entries',

  // Vault card & detail modal
  'detail.copiedBanner': 'Copied {label} · clears in {seconds}s',

  // Entry forms & types
  'entry.demoTag': 'Demo vault',

  // Export & Import modals
  'transfer.exportTitle': 'Export vault.',
  'transfer.exportWarningTitle': 'Plaintext file warning',
  'transfer.exportWarningBody':
    'Exporting decrypts your vault locally in your browser and saves an unencrypted JSON file. Keep it safe and delete it once you no longer need it.',
  'transfer.exportEmpty': 'Your vault currently has no entries to export.',
  'transfer.exportReadyBefore': 'Ready to export ',
  'transfer.exportReadyAfter': ' as Lock Room JSON.',
  'transfer.exportAck':
    'I understand the exported file will be in unencrypted plain text.',
  'transfer.exportBtn': 'Export JSON',
  'transfer.exportError': 'Could not export your vault. Try again.',
  'transfer.exporting': 'Decrypting entries locally ({done} / {total})…',
  'transfer.exportProgressAria': 'Export progress',
  'transfer.exportedBefore.one': 'Exported ',
  'transfer.exportedBefore.other': 'Exported ',
  'transfer.exportedTo': ' to ',
  'transfer.exportSkipped.one':
    'Skipped {count} entry that could not be decrypted:',
  'transfer.exportSkipped.other':
    'Skipped {count} entries that could not be decrypted:',
  'transfer.importTitle': 'Import vault.',
  'transfer.importIntroBefore': 'Import from ',
  'transfer.importIntroOr': ' or ',
  'transfer.importIntroAfter':
    '. Every entry is parsed and encrypted locally before upload.',
  'transfer.importFileLabel': 'Select backup file (.json or .csv)',
  'transfer.importFileAria': 'Import file',
  'transfer.importReadError': 'Could not read the selected file.',
  'transfer.importFailError':
    'Could not encrypt and import entries. Try again.',
  'transfer.importWillCreate.one': ' will be encrypted and created',
  'transfer.importWillCreate.other': ' will be encrypted and created',
  'transfer.importWillSkip.one': '{count} invalid row will be skipped',
  'transfer.importWillSkip.other': '{count} invalid rows will be skipped',
  'transfer.importListAria': 'Entries to import',
  'transfer.importFavoriteAria': 'Favorite',
  'transfer.importMore.one': '+{count} more entry',
  'transfer.importMore.other': '+{count} more entries',
  'transfer.importInvalidHeading': 'Invalid rows to be ignored:',
  'transfer.importRow': 'Row {row} ({label})',
  'transfer.importRowUnnamed': 'Row {row}',
  'transfer.error.emptyFile': 'The selected file is empty.',
  'transfer.error.emptyCsv': 'The selected CSV file is empty.',
  'transfer.error.malformedCsv': 'Malformed CSV: unclosed quoted field.',
  'transfer.error.invalidJson': 'Invalid JSON file.',
  'transfer.error.unrecognizedJson':
    'Unrecognized JSON format. Expected a Lock Room export file.',
  'transfer.error.unsupportedFormat':
    'Unsupported file format. Use a Lock Room JSON, Bitwarden CSV, or Chrome CSV file.',
  'transfer.reason.missingNameAndUrl': 'Missing entry name and URL',
  'transfer.reason.missingCredentials': 'Missing password, username or note',
  'transfer.reason.missingName': 'Missing entry name',
  'transfer.reason.missingSecret': 'Missing secret content',
  'transfer.reason.notAnObject': 'Entry must be an object',
  'transfer.reason.missingTitle': 'Missing title',
  'transfer.reason.missingContent': 'Missing content',
  'transfer.reason.decryptFailed': 'Could not decrypt entry',
  'transfer.reason.saveFailed': 'Failed to save entry',
  'transfer.importChangeFile': 'Change file',
  'transfer.importSubmit.one': 'Import {count} entry',
  'transfer.importSubmit.other': 'Import {count} entries',
  'transfer.importing': 'Encrypting and uploading entries ({done} / {total})…',
  'transfer.importProgressAria': 'Import progress',
  'transfer.importedBefore.one': 'Imported ',
  'transfer.importedBefore.other': 'Imported ',
  'transfer.importSkippedDone.one': 'Skipped {count} invalid or failed entry:',
  'transfer.importSkippedDone.other':
    'Skipped {count} invalid or failed entries:',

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
