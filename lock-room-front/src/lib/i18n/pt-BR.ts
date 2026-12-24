import type { TranslationKey } from './en'

export const ptBR: Record<TranslationKey, string> = {
  // Seletor de idioma
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Ações e rótulos comuns
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',

  // Barra superior e cabeçalho do dashboard
  'dashboard.encryptedCount.one': '{count} entrada criptografada',
  'dashboard.encryptedCount.other': '{count} entradas criptografadas',

  // Card e modal de detalhes
  'detail.copiedBanner': 'Copiado: {label} · limpa em {seconds}s',

  // Exportar e importar
  'transfer.importWillSkip.one': '{count} linha inválida será ignorada',
  'transfer.importWillSkip.other': '{count} linhas inválidas serão ignoradas',

  // Gerador de senhas
  'generator.dialogTag': 'Gerador',
  'generator.dialogTitle': 'Gerar uma senha.',
  'generator.dialogIntro':
    'Criada no seu navegador. Nada é enviado nem armazenado.',
  'generator.saveAsEntry': 'Salvar como entrada',
  'generator.inlineButton': 'Gerador de senhas',
  'generator.usePassword': 'Usar senha',
  'generator.outputAria': 'Senha gerada',
  'generator.refreshAria': 'Gerar outra senha',
  'generator.refreshTitle': 'Gerar outra',
  'generator.captionPrefix': 'Senha ',
  'generator.captionMain': 'gerada',
  'generator.copyFailed':
    'Não foi possível copiar. Selecione a senha e copie manualmente.',
  'generator.copiedStatus': 'Senha copiada para a área de transferência',
  'generator.length': 'Tamanho',
  'generator.decreaseLength': 'Diminuir tamanho',
  'generator.increaseLength': 'Aumentar tamanho',
  'generator.lengthAria': 'Tamanho da senha',
  'generator.charTypesAria': 'Tipos de caracteres',
  'generator.lowercase': 'Minúsculas',
  'generator.uppercase': 'Maiúsculas',
  'generator.numbers': 'Números',
  'generator.symbols': 'Símbolos',
  'generator.strength.Weak': 'Fraca',
  'generator.strength.Fair': 'Média',
  'generator.strength.Good': 'Boa',
  'generator.strength.Strong': 'Forte',
  'generator.strengthAria': 'Força {label}, {bits} bits',

  // Landing page
  'landing.hero.label': 'Cofre de senhas zero-knowledge',

  'landing.gen.tag': 'Gerador de senhas',
  'landing.gen.title': 'Gere uma senha.',
  'landing.gen.intro1': 'Seu navegador gera a senha localmente.',
  'landing.gen.intro2': 'O Lock Room nunca envia nem salva.',
}
