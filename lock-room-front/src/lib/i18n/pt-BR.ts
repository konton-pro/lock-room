import type { TranslationKey } from './en'

export const ptBR: Record<TranslationKey, string> = {
  // Seletor de idioma
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Barra superior e cabeçalho do dashboard
  'dashboard.encryptedCount.one': '{count} entrada criptografada',
  'dashboard.encryptedCount.other': '{count} entradas criptografadas',

  // Card e modal de detalhes
  'detail.copiedBanner': 'Copiado: {label} · limpa em {seconds}s',

  // Exportar e importar
  'transfer.importWillSkip.one': '{count} linha inválida será ignorada',
  'transfer.importWillSkip.other': '{count} linhas inválidas serão ignoradas',

  // Landing page
  'landing.hero.label': 'Cofre de senhas zero-knowledge',
}
