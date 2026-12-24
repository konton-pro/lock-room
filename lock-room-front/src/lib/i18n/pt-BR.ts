import type { TranslationKey } from './en'

export const ptBR: Record<TranslationKey, string> = {
  // Seletor de idioma
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Ações e rótulos comuns
  'common.cancel': 'Cancelar',
  'common.done': 'Concluir',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',
  'common.entries.one': '{count} entrada',
  'common.entries.other': '{count} entradas',

  // Barra superior e cabeçalho do dashboard
  'dashboard.encryptedCount.one': '{count} entrada criptografada',
  'dashboard.encryptedCount.other': '{count} entradas criptografadas',

  // Card e modal de detalhes
  'detail.copiedBanner': 'Copiado: {label} · limpa em {seconds}s',

  // Formulários e tipos de entrada
  'entry.demoTag': 'Cofre demo',

  // Exportar e importar
  'transfer.exportTitle': 'Exportar cofre.',
  'transfer.exportWarningTitle': 'Aviso de arquivo sem criptografia',
  'transfer.exportWarningBody':
    'A exportação descriptografa seu cofre localmente no navegador e salva um arquivo JSON sem criptografia. Guarde em segurança e apague-o quando não precisar mais.',
  'transfer.exportEmpty':
    'Seu cofre não tem entradas para exportar no momento.',
  'transfer.exportReadyBefore': 'Pronto para exportar ',
  'transfer.exportReadyAfter': ' em formato JSON do Lock Room.',
  'transfer.exportAck':
    'Entendo que o arquivo exportado estará em texto plano sem criptografia.',
  'transfer.exportBtn': 'Exportar JSON',
  'transfer.exportError':
    'Não foi possível exportar seu cofre. Tente novamente.',
  'transfer.exporting':
    'Descriptografando entradas localmente ({done} / {total})…',
  'transfer.exportProgressAria': 'Progresso da exportação',
  'transfer.exportedBefore.one': 'Exportada ',
  'transfer.exportedBefore.other': 'Exportadas ',
  'transfer.exportedTo': ' para ',
  'transfer.exportSkipped.one':
    'Ignorada {count} entrada que não pôde ser descriptografada:',
  'transfer.exportSkipped.other':
    'Ignoradas {count} entradas que não puderam ser descriptografadas:',
  'transfer.importTitle': 'Importar cofre.',
  'transfer.importIntroBefore': 'Importe de ',
  'transfer.importIntroOr': ' ou ',
  'transfer.importIntroAfter':
    '. Cada entrada é lida e criptografada localmente antes do envio.',
  'transfer.importFileLabel': 'Selecionar arquivo de backup (.json ou .csv)',
  'transfer.importFileAria': 'Arquivo para importação',
  'transfer.importReadError': 'Não foi possível ler o arquivo selecionado.',
  'transfer.importFailError':
    'Não foi possível criptografar e importar as entradas. Tente novamente.',
  'transfer.importWillCreate.one': ' será criptografada e criada',
  'transfer.importWillCreate.other': ' serão criptografadas e criadas',
  'transfer.importWillSkip.one': '{count} linha inválida será ignorada',
  'transfer.importWillSkip.other': '{count} linhas inválidas serão ignoradas',
  'transfer.importListAria': 'Entradas para importar',
  'transfer.importFavoriteAria': 'Favorita',
  'transfer.importMore.one': '+{count} entrada adicional',
  'transfer.importMore.other': '+{count} entradas adicionais',
  'transfer.importInvalidHeading': 'Linhas inválidas que serão ignoradas:',
  'transfer.importRow': 'Linha {row} ({label})',
  'transfer.importRowUnnamed': 'Linha {row}',
  'transfer.error.emptyFile': 'O arquivo selecionado está vazio.',
  'transfer.error.emptyCsv': 'O arquivo CSV selecionado está vazio.',
  'transfer.error.malformedCsv':
    'CSV malformado: campo com aspas não fechadas.',
  'transfer.error.invalidJson': 'Arquivo JSON inválido.',
  'transfer.error.unrecognizedJson':
    'Formato JSON não reconhecido. Use um arquivo exportado pelo Lock Room.',
  'transfer.error.unsupportedFormat':
    'Formato de arquivo não suportado. Use um arquivo Lock Room JSON, Bitwarden CSV ou Chrome CSV.',
  'transfer.reason.missingNameAndUrl': 'Sem nome e sem URL',
  'transfer.reason.missingCredentials': 'Sem senha, usuário ou nota',
  'transfer.reason.missingName': 'Sem nome',
  'transfer.reason.missingSecret': 'Sem conteúdo secreto',
  'transfer.reason.notAnObject': 'A entrada precisa ser um objeto',
  'transfer.reason.missingTitle': 'Sem título',
  'transfer.reason.missingContent': 'Sem conteúdo',
  'transfer.reason.decryptFailed': 'Não foi possível descriptografar a entrada',
  'transfer.reason.saveFailed': 'Falha ao salvar a entrada',
  'transfer.importChangeFile': 'Trocar arquivo',
  'transfer.importSubmit.one': 'Importar {count} entrada',
  'transfer.importSubmit.other': 'Importar {count} entradas',
  'transfer.importing':
    'Criptografando e enviando entradas ({done} / {total})…',
  'transfer.importProgressAria': 'Progresso da importação',
  'transfer.importedBefore.one': 'Importada ',
  'transfer.importedBefore.other': 'Importadas ',
  'transfer.importSkippedDone.one':
    'Ignorada {count} entrada inválida ou com falha:',
  'transfer.importSkippedDone.other':
    'Ignoradas {count} entradas inválidas ou com falha:',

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
