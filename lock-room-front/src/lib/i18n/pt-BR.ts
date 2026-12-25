import type { TranslationKey } from './en'

export const ptBR: Record<TranslationKey, string> = {
  // Seletor de idioma
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.ptBR': 'PT',
  'lang.switchToEn': 'Switch language to English',
  'lang.switchToPtBR': 'Mudar idioma para Português (Brasil)',

  // Títulos das páginas
  'title.home': 'Cofre de Senhas Zero-Knowledge',
  'title.login': 'Entrar',
  'title.register': 'Criar cofre',
  'title.unlock': 'Desbloquear cofre',
  'title.recover': 'Recuperar acesso',
  'title.upgrade': 'Atualizar cofre',
  'title.generator': 'Gerador de senhas',
  'title.dashboard': 'Cofre',
  'title.security': 'Segurança',
  'title.about': 'Sobre',

  // Ações e rótulos comuns
  'common.cancel': 'Cancelar',
  'common.close': 'Fechar',
  'common.done': 'Concluir',
  'common.save': 'Salvar',
  'common.saving': 'Salvando…',
  'common.loading': 'Carregando…',
  'common.retry': 'Tentar novamente',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',
  'common.copying': 'Copiando',
  'common.show': 'Mostrar',
  'common.hide': 'Ocultar',
  'common.processing': 'Processando…',
  'common.backHome': 'Voltar ao início',
  'common.backToLogin': 'Voltar ao login',
  'common.backToVault': 'Voltar ao cofre',
  'common.entries.one': '{count} entrada',
  'common.entries.other': '{count} entradas',
  'common.entriesProgress.one': '{done} / {count} entrada',
  'common.entriesProgress.other': '{done} / {count} entradas',
  'common.secondSingular': 'segundo',
  'common.secondPlural': 'segundos',

  // Auth layout & campos
  'auth.login.label': 'Autenticação',
  'auth.login.title': 'Bem-vindo de volta.',
  'auth.login.intro': 'Entre para acessar seu cofre criptografado.',
  'auth.login.caption': 'Seus segredos.',
  'auth.register.label': 'Cadastro',
  'auth.register.title': 'Crie seu cofre.',
  'auth.register.intro': 'Um cofre privado para todos os seus segredos.',
  'auth.register.caption': 'Suas chaves.',
  'auth.verify.label': 'Recuperação · 01 / 02',
  'auth.verify.title': 'Recuperar acesso.',
  'auth.verify.intro':
    'Informe seu e-mail e a chave de recuperação salva ao criar seu cofre.',
  'auth.verify.caption': 'Suas chaves.',
  'auth.generator.label': 'Ferramentas',
  'auth.generator.title': 'Gerador de senhas.',
  'auth.generator.intro':
    'Gerado no seu navegador. Apenas suas preferências são salvas.',
  'auth.generator.caption': 'Suas chaves.',
  'auth.reset.label': 'Recuperação · 02 / 02',
  'auth.reset.title': 'Nova senha.',
  'auth.reset.intro':
    'Chave de recuperação verificada. Escolha uma nova senha mestra para o seu cofre.',
  'auth.reset.caption': 'Seus segredos.',
  'auth.unlock.label': 'Desbloqueio rápido',
  'auth.unlock.title': 'Desbloquear cofre.',
  'auth.unlock.intro':
    'Digite seu PIN para descriptografar seu cofre neste navegador.',
  'auth.unlock.caption': 'Suas chaves.',
  'auth.twoFactor.label': 'Duas etapas',
  'auth.twoFactor.title': 'Confirme que é você.',
  'auth.twoFactor.intro':
    'Digite o código do seu app autenticador para abrir o cofre.',
  'auth.twoFactor.backupIntro':
    'Digite um dos seus códigos de backup para abrir o cofre.',
  'auth.twoFactor.caption': 'Suas chaves.',
  'auth.failedCodes.label': 'Alerta de segurança',
  'auth.failedCodes.title': 'Foi você?',
  'auth.failedCodes.intro':
    'Você já entrou. Confira isto antes de abrir o cofre.',
  'auth.failedCodes.count.one':
    'Um código de duas etapas errado foi digitado desde a última vez que você usou um válido.',
  'auth.failedCodes.count.other':
    '{count} códigos de duas etapas errados foram digitados desde a última vez que você usou um válido.',
  'auth.failedCodes.advice':
    'Quem chega nessa etapa normalmente sabe a sua senha mestra. Se não foi você, troque a senha agora.',
  'auth.failedCodes.changePassword': 'Trocar senha mestra',
  'auth.failedCodes.itWasMe': 'Fui eu, abrir meu cofre',
  'auth.switch.alreadyHave': 'Já tem um cofre?',
  'auth.switch.signIn': 'Entrar',
  'auth.switch.needSafe': 'Precisa de um lugar seguro para guardar?',
  'auth.switch.newHere': 'Novo no Lock Room?',
  'auth.switch.createVault': 'Criar cofre',
  'auth.field.forgotPassword': 'Esqueceu a senha?',
  'auth.field.show': '[ VER ]',
  'auth.field.hide': '[ OCULTAR ]',
  'auth.field.min8Hint': 'Pelo menos 8 caracteres',
  'auth.error.NAME_REQUIRED': 'Informe seu nome de exibição.',
  'auth.error.INVALID_EMAIL_FORMAT': 'Informe um endereço de e-mail válido.',
  'auth.error.MIN_8_CHARS_REQUIRED': 'Use pelo menos 8 caracteres.',
  'auth.error.PASSWORDS_DO_NOT_MATCH': 'As senhas não coincidem.',
  'auth.error.INVALID_RECOVERY_KEY_FORMAT':
    'Informe todos os 64 caracteres da sua chave de recuperação.',

  // Login
  'login.emailLabel': 'Endereço de e-mail',
  'login.emailPlaceholder': 'voce@exemplo.com',
  'login.passwordLabel': 'Senha mestra',
  'login.passwordPlaceholder': 'Digite sua senha',
  'login.submit': 'Acessar cofre',
  'login.error.credentials':
    'Não foi possível entrar. Verifique seu e-mail e senha e tente novamente.',
  'login.error.legacyDisabled':
    'Este cofre precisa de uma atualização de segurança. Use sua chave de recuperação para restaurar o acesso.',
  'login.error.challengeExpired':
    'Esse acesso demorou demais. Digite sua senha novamente.',
  'login.error.rateLimited':
    'Muitas tentativas. Aguarde um minuto e tente novamente.',

  // Cadastro
  'register.nameLabel': 'Nome de exibição',
  'register.namePlaceholder': 'Seu nome',
  'register.emailLabel': 'Endereço de e-mail',
  'register.emailPlaceholder': 'voce@exemplo.com',
  'register.passwordLabel': 'Senha mestra',
  'register.passwordPlaceholder': 'Crie uma senha',
  'register.confirmLabel': 'Confirmar senha',
  'register.confirmPlaceholder': 'Repita sua senha',
  'register.submit': 'Criar cofre',
  'register.error': 'Não foi possível criar seu cofre. Tente novamente.',

  // Modal de chave de recuperação
  'recoveryModal.tag': 'Chave de recuperação',
  'recoveryModal.titleNew': 'Salve sua nova chave.',
  'recoveryModal.title': 'Salve sua chave.',
  'recoveryModal.introReplace':
    'Esta chave substitui a atual somente se a troca de senha for concluída. Guarde ambas até ver a confirmação.',
  'recoveryModal.introInitial':
    'Use esta chave para recuperar seu cofre caso esqueça sua senha mestra.',
  'recoveryModal.introWarning':
    'Guarde em um local seguro. Você não verá esta chave novamente.',
  'recoveryModal.copyKey': 'Copiar chave',
  'recoveryModal.download': 'Baixar',
  'recoveryModal.copyFailed':
    'Falha ao copiar. Selecione a chave manualmente ou faça o download.',
  'recoveryModal.confirmCheckbox': 'Já salvei minha chave de recuperação.',
  'recoveryModal.defaultAction': 'Continuar para o login',
  'recoveryModal.cancelChange': 'Cancelar troca de senha',
  'recoveryModal.fileContent':
    'CHAVE DE RECUPERAÇÃO DO LOCK-ROOM\n\n{key}\n\nGuarde este arquivo em um lugar seguro. Não compartilhe com ninguém.',

  // Recuperação
  'recover.recoveryKeyLabel': 'Chave de recuperação',
  'recover.recoveryKeyPlaceholder': 'Cole a chave de recuperação',
  'recover.verifyError':
    'Não foi possível validar seu e-mail e chave de recuperação. Verifique ambos e tente novamente.',
  'recover.verifySubmit': 'Verificar chave',
  'recover.newPasswordLabel': 'Nova senha mestra',
  'recover.resetError':
    'Não foi possível atualizar sua senha. Tente novamente.',
  'recover.resetSubmit': 'Redefinir senha',

  // Desbloqueio rápido (PIN)
  'unlock.signedInAs': 'Conectado como',
  'unlock.quickPin': 'PIN rápido',
  'unlock.digitsRange': '{min}–{max} dígitos',
  'unlock.digitsCount': '{count} / {min}–{max}',
  'unlock.attemptsAria': '{remaining} de {max} tentativas de PIN restantes',
  'unlock.keypadAria': 'Teclado numérico de PIN',
  'unlock.clearPin': 'Limpar PIN',
  'unlock.clearKey': 'LIMPAR',
  'unlock.backspace': 'Apagar dígito',
  'unlock.submit': 'Desbloquear cofre',
  'unlock.forgotPin': 'Esqueceu seu PIN?',
  'unlock.useMasterPassword': 'Usar senha mestra',
  'unlock.error.invalidLength':
    'Digite um PIN numérico de {min} a {max} dígitos.',
  'unlock.error.invalidPin.one': 'PIN inválido. {count} tentativa restante.',
  'unlock.error.invalidPin.other':
    'PIN inválido. {count} tentativas restantes.',
  'unlock.error.remainingBeforeSignIn.one':
    '{count} tentativa restante antes de exigir login completo.',
  'unlock.error.remainingBeforeSignIn.other':
    '{count} tentativas restantes antes de exigir login completo.',

  // Auto-lock
  'autoLock.ariaLabel': 'Aviso de bloqueio por inatividade',
  'autoLock.title': 'Cofre bloqueando em breve',
  'autoLock.body': 'Bloqueando por inatividade em',
  'autoLock.lockNow': 'Bloquear agora',
  'autoLock.stayUnlocked': 'Manter desbloqueado',
  'autoLock.option.never': 'Nunca',
  'autoLock.option.oneMinute': '1 minuto',
  'autoLock.option.default': '15 minutos (Padrão)',
  'autoLock.option.minutes': '{minutes} minutos',

  // Atualização de conta legada
  'upgrade.label': 'Atualização de segurança',
  'upgrade.labelStep1': 'Atualização de segurança · 01 / 02',
  'upgrade.labelStep2': 'Atualização de segurança · 02 / 02',
  'upgrade.title.upgrade': 'Atualize seu cofre.',
  'upgrade.intro.upgrade':
    'Sua senha mestra ficará apenas neste dispositivo, mesmo ao fazer login.',
  'upgrade.title.working': 'Atualizando seu cofre.',
  'upgrade.intro.working':
    'Tudo roda no seu navegador. Suas entradas não são recriptografadas.',
  'upgrade.title.confirm': 'Confirmar senha.',
  'upgrade.intro.confirm':
    'Entre uma vez com a credencial atualizada para confirmar que ela abre seu cofre.',
  'upgrade.title.done': 'Cofre atualizado.',
  'upgrade.intro.done':
    'Entre nos seus outros dispositivos usando a mesma senha.',
  'upgrade.title.failed': 'A atualização não terminou.',
  'upgrade.intro.failed':
    'Nada mudou. Seu cofre, senha e chave de recuperação continuam iguais.',
  'upgrade.keepOpen':
    'Mantenha esta página aberta até a atualização ser confirmada.',
  'upgrade.note.entries': 'Suas entradas permanecem exatamente como estão.',
  'upgrade.note.recovery': 'Sua chave de recuperação continua funcionando.',
  'upgrade.note.devices': 'Outros dispositivos serão desconectados.',
  'upgrade.submit': 'Atualizar cofre',
  'upgrade.preferRecovery': 'Prefere usar a chave de recuperação?',
  'upgrade.useRecoveryKey': 'Usar chave de recuperação',
  'upgrade.creatingSignIn': 'Criando seu novo login…',
  'upgrade.progressAria': 'Atualização do cofre',
  'upgrade.confirmSubmit': 'Confirmar atualização',
  'upgrade.checkingVault': 'Verificando seu cofre…',
  'upgrade.checkAria': 'Verificação do cofre',
  'upgrade.doneSummary.one':
    '{count} entrada inalterada. Outras sessões foram encerradas.',
  'upgrade.doneSummary.other':
    '{count} entradas inalteradas. Outras sessões foram encerradas.',
  'upgrade.doneRecoveryNote':
    'Sua chave de recuperação continua válida. Você não precisa de uma nova.',
  'upgrade.openVault': 'Abrir cofre',
  'upgrade.tryAgain': 'Tentar novamente',
  'upgrade.notNow': 'Agora não?',
  'upgrade.error.createFailed': 'Não foi possível criar o novo login.',
  'upgrade.error.sessionExpired': 'A sessão de atualização expirou.',
  'upgrade.error.passwordMismatch': 'A senha não confere. Tente novamente.',
  'upgrade.error.cannotOpenVault':
    'O novo login não conseguiu abrir seu cofre.',
  'upgrade.error.entriesUnchecked':
    'Não foi possível verificar algumas entradas.',
  'upgrade.error.confirmFailed': 'Não foi possível confirmar o novo login.',

  // Configurações de segurança e PIN
  'security.title': 'Segurança.',
  'security.intro': 'Como você entra no cofre e quando ele se tranca.',
  'security.accountTitle': 'Acesso à conta',
  'security.accountDesc': 'Vale em todos os dispositivos em que você entra.',
  'security.browserTitle': 'Neste navegador',
  'security.browserDesc':
    'Vale só para o navegador que você está usando agora.',
  'security.passwordTitle': 'Senha mestra',
  'security.passwordDesc': 'Abre e criptografa o seu cofre.',
  'security.currentPassword': 'Senha atual',
  'security.newPassword': 'Nova senha',
  'security.confirmNewPassword': 'Confirmar nova senha',
  'security.noteDevices': 'Outros dispositivos serão desconectados.',
  'security.noteRecovery':
    'Você precisará salvar uma nova chave de recuperação.',
  'security.submit': 'Alterar senha',
  'security.error.currentRequired': 'Digite sua senha atual.',
  'security.error.samePassword': 'Escolha uma senha diferente.',
  'security.error.incorrectCurrent': 'Senha atual incorreta.',
  'security.error.unchanged':
    'Não foi possível alterar a senha. Sua senha e seu cofre continuam iguais.',
  'security.error.tooLarge':
    'Este cofre passa do limite de transferência de 16 MiB. Nada mudou.',
  'security.step.preparing': 'Verificando sua senha…',
  'security.step.encrypting': 'Recriptografando seu cofre…',
  'security.step.confirm': 'Salve a nova chave de recuperação.',
  'security.step.saving': 'Salvando seu cofre…',
  'security.step.checking': 'Verificando se a alteração foi salva…',
  'security.successTitle': 'Senha alterada.',
  'security.successUpdated.one': '{count} entrada atualizada. ',
  'security.successUpdated.other': '{count} entradas atualizadas. ',
  'security.successSessions': 'Outras sessões foram encerradas.',
  'security.successRecovery':
    'Sua nova chave de recuperação está ativa. Você pode descartar a antiga.',
  'security.expiredTitle': 'Entre novamente.',
  'security.expiredBody':
    'Sua sessão ou cofre mudou. Se você salvou uma nova chave de recuperação, guarde ambas até confirmar qual senha funciona.',
  'security.unknownTitle': 'Conexão perdida.',
  'security.unknownBody':
    'Não foi possível confirmar a alteração. Guarde ambas as chaves de recuperação e verifique o status antes de tentar novamente.',
  'security.checkStatus': 'Verificar status',
  'security.keepOpen':
    'Mantenha esta página aberta até a alteração ser confirmada.',
  'security.vaultUpdateAria': 'Atualização do cofre',
  'security.confirmRecoveryAction': 'Confirmar troca de senha',
  'security.autoLockLabel': 'Bloqueio automático',
  'security.autoLockDesc':
    'Tranca o cofre após um tempo sem uso, com aviso antes.',
  'security.clipboardLabel': 'Limpeza da área de transferência',
  'security.clipboardDesc':
    'Apaga o segredo que você copiou, se ele ainda estiver lá.',
  'security.clipboardValue': '{seconds} segundos',

  // Two-factor
  'twoFactor.title': 'Verificação em duas etapas',
  'twoFactor.description':
    'Pede um código de um app autenticador quando você entra com a senha mestra.',
  'twoFactor.setupNote':
    'O desbloqueio rápido com PIN não pede o código. Redefinir a senha com a chave de recuperação desativa as duas etapas, então guarde essa chave em um lugar seguro.',
  'twoFactor.upgradeFirst':
    'Atualize seu cofre para o novo acesso para usar a verificação em duas etapas.',
  'twoFactor.setupBtn': 'Configurar duas etapas',
  'twoFactor.continue': 'Continuar',
  'twoFactor.qrAria': 'QR code para o seu app autenticador',
  'twoFactor.scanIntro':
    'Escaneie este código com um app autenticador, como Google Authenticator ou Authy, e digite o código de 6 dígitos que ele mostrar.',
  'twoFactor.manualIntro': 'Não consegue escanear? Digite esta chave no app:',
  'twoFactor.codeLabel': 'Código de verificação',
  'twoFactor.backupCodeLabel': 'Código de backup',
  'twoFactor.useBackupCode': 'Usar um código de backup',
  'twoFactor.useApp': 'Usar o app autenticador',
  'twoFactor.lostAccess': 'Usar chave de recuperação',
  'twoFactor.enableSubmit': 'Ativar duas etapas',
  'twoFactor.codesTitle': 'Verificação ativada. Salve seus códigos de backup.',
  'twoFactor.codesIntro':
    'Cada um permite entrar uma vez se você perder o celular. Eles não serão mostrados de novo.',
  'twoFactor.codesAria': 'Códigos de backup',
  'twoFactor.copyCodes': 'Copiar códigos',
  'twoFactor.copiedHint':
    'Códigos copiados. Cole agora: a área de transferência é limpa em {seconds} segundos.',
  'twoFactor.copyFailed':
    'Não foi possível copiar os códigos. Selecione e copie, ou baixe o arquivo.',
  'twoFactor.codesDone': 'Já salvei',
  'twoFactor.codesFile':
    'Códigos de backup do Lock Room\n\n{codes}\n\nCada código funciona uma vez. Guarde-os longe da sua senha mestra.\n',
  'twoFactor.codesLeft.one': 'Resta {count} código de backup.',
  'twoFactor.codesLeft.other': 'Restam {count} códigos de backup.',
  'twoFactor.replaceBtn': 'Novos códigos de backup',
  'twoFactor.replaceIntro':
    'Seus códigos de backup atuais deixarão de funcionar. Digite um código para continuar.',
  'twoFactor.replaceSubmit': 'Gerar novos códigos',
  'twoFactor.disableBtn': 'Desativar',
  'twoFactor.disableIntro':
    'Digite um código para desativar a verificação em duas etapas.',
  'twoFactor.disableSubmit': 'Desativar duas etapas',
  'twoFactor.notice.disabled': 'Verificação em duas etapas desativada.',
  'twoFactor.error.password': 'Senha mestra incorreta.',
  'twoFactor.error.incomplete': 'Digite o código completo.',
  'twoFactor.error.invalidCode':
    'Esse código não é válido. Espere o próximo e tente novamente.',
  'twoFactor.error.invalidBackupCode':
    'Esse código de backup não é válido ou já foi usado.',
  'twoFactor.error.lockedMinutes.one':
    'Muitos códigos errados. Aguarde {count} minuto e tente novamente.',
  'twoFactor.error.lockedMinutes.other':
    'Muitos códigos errados. Aguarde {count} minutos e tente novamente.',
  'twoFactor.error.lockedHours.one':
    'Muitos códigos errados. Aguarde {count} hora e tente novamente.',
  'twoFactor.error.lockedHours.other':
    'Muitos códigos errados. Aguarde {count} horas e tente novamente.',
  'twoFactor.error.failed': 'Algo deu errado. Tente novamente.',
  'twoFactor.error.status':
    'Não foi possível verificar o status das duas etapas.',

  'pin.title': 'Desbloqueio rápido com PIN',
  'extension.title': 'Extensão do navegador',
  'extension.description':
    'Lê o seu cofre e adiciona itens. Editar e apagar só é possível por aqui.',
  'extension.connected': 'Conectada',
  'extension.disconnected': 'Não conectada',
  'extension.usage': 'Conectada em {connected}. Último uso em {used}.',
  'extension.disconnectBtn': 'Desconectar',
  'extension.notice.disconnected': 'Extensão desconectada.',
  'extension.error.status':
    'Não foi possível verificar a extensão do navegador.',
  'extension.error.disconnect':
    'Não foi possível desconectar a extensão. Tente novamente.',
  'pin.enabled': 'Ativado',
  'pin.disabled': 'Desativado',
  'pin.description': 'Abre o cofre neste navegador sem a senha mestra.',
  'pin.setupNote':
    'Após {maxAttempts} tentativas erradas, o PIN é apagado e a senha mestra volta a ser exigida.',
  'pin.setupBtn': 'Configurar PIN',
  'pin.changeBtn': 'Alterar PIN',
  'pin.removeBtn': 'Remover PIN',
  'pin.currentLabel': 'PIN atual',
  'pin.newLabel': 'Novo PIN',
  'pin.confirmLabel': 'Confirmar PIN',
  'pin.confirmNewLabel': 'Confirmar novo PIN',
  'pin.enableSubmit': 'Ativar PIN',
  'pin.updateSubmit': 'Atualizar PIN',
  'pin.updating': 'Atualizando…',
  'pin.match': 'Confere',
  'pin.mismatch': 'Diferente',
  'pin.repeat': 'Repita o PIN',
  'pin.notice.enabled': 'Desbloqueio rápido com PIN ativado neste navegador.',
  'pin.notice.updated': 'PIN atualizado.',
  'pin.notice.removed': 'Desbloqueio rápido com PIN removido.',
  'pin.error.length': 'O PIN deve ter de {min} a {max} dígitos.',
  'pin.error.newLength': 'O novo PIN deve ter de {min} a {max} dígitos.',
  'pin.error.mismatch': 'A confirmação do PIN não confere.',
  'pin.error.newMismatch': 'A confirmação do novo PIN não confere.',
  'pin.error.enableFailed':
    'Não foi possível ativar o PIN agora. Entre novamente com sua senha mestra e tente de novo.',
  'pin.error.enterCurrent': 'Digite seu PIN atual.',
  'pin.error.incorrectCurrent.one':
    'PIN atual incorreto. {count} tentativa restante.',
  'pin.error.incorrectCurrent.other':
    'PIN atual incorreto. {count} tentativas restantes.',

  // Barra superior e cabeçalho do dashboard
  'topbar.account': 'Conta',
  'topbar.settingsFor': 'Configurações de {name}',
  'topbar.settings': 'Configurações',
  'topbar.security': 'Segurança',
  'topbar.lockVault': 'Trancar cofre',
  'topbar.importVault': 'Importar cofre',
  'topbar.exportVault': 'Exportar cofre',
  'topbar.logOut': 'Sair',

  'dashboard.title': 'Seu cofre.',
  'dashboard.loadingEntries': 'Carregando entradas…',
  'dashboard.vaultUnavailable': 'Cofre indisponível',
  'dashboard.encryptedCount.one': '{count} entrada criptografada',
  'dashboard.encryptedCount.other': '{count} entradas criptografadas',
  'dashboard.lastAdded': 'Última adição em {date}',
  'dashboard.loadError': 'Não foi possível carregar as entradas.',

  // Barra de ferramentas e lista
  'toolbar.aria': 'Ferramentas do cofre',
  'toolbar.searchPlaceholder': 'Buscar entradas',
  'toolbar.newestFirst': 'Mais recentes',
  'toolbar.oldestFirst': 'Mais antigas',
  'toolbar.listView': 'Visualização em lista',
  'toolbar.gridView': 'Visualização em grade',
  'toolbar.generateAria': 'Gerar uma senha',
  'toolbar.generate': 'Gerar',
  'toolbar.newEntry': 'Nova entrada',

  'entries.filterByTag': 'Filtrar por tag',
  'entries.tags': 'Tags',
  'entries.all': 'Todas',
  'entries.emptyVault': 'Seu cofre está vazio.',
  'entries.noMatches': 'Nenhuma entrada encontrada.',
  'entries.noMatchQueryTag':
    'Nenhuma entrada corresponde a “{query}” em #{tag}.',
  'entries.noMatchQuery': 'Nenhuma entrada corresponde a “{query}”.',
  'entries.noMatchTag': 'Nenhuma entrada com a tag #{tag}.',
  'entries.clearFilters': 'Limpar filtros',
  'entries.clearFilter': 'Limpar filtro',
  'entries.clearSearch': 'Limpar busca',
  'entries.favorites': 'Favoritos',
  'entries.allEntries': 'Todas as entradas',
  'entries.vaultEntriesAria': 'Entradas do cofre',

  // Card e modal de detalhes
  'card.unavailableTitle': 'Título indisponível',
  'card.contentUnavailable': 'Conteúdo indisponível',
  'card.contentHidden': 'Conteúdo oculto',
  'card.openDetails': 'Abrir detalhes de {id}',
  'card.revealContent': 'Revelar conteúdo',
  'card.hideContent': 'Ocultar conteúdo',
  'card.addFavorite': 'Adicionar aos favoritos',
  'card.removeFavorite': 'Remover dos favoritos',
  'card.entryTagsAria': 'Tags da entrada',
  'card.deleteEntry': 'Excluir entrada',
  'card.editEntry': 'Editar entrada',
  'card.copyContent': 'Copiar conteúdo',
  'card.feedbackDeleting': 'EXCLUINDO',
  'card.feedbackCopying': 'COPIANDO',
  'card.feedbackCopyFailed': 'ERRO AO COPIAR',
  'card.feedbackCopied': 'COPIADO',

  'detail.created': 'Criada em {date}',
  'detail.changeIcon': 'Alterar ícone',
  'detail.cardholder': 'Titular',
  'detail.validThru': 'Validade',
  'detail.expiryPlaceholder': 'MM/AA',
  'detail.copyField': 'Copiar {label}',
  'detail.copiedBanner': 'Copiado: {label} · limpa em {seconds}s',
  'detail.copyFailed':
    'Não foi possível copiar. Revele o conteúdo e copie manualmente.',
  'detail.reveal': 'Revelar',
  'detail.field.username': 'Usuário',
  'detail.field.password': 'Senha',
  'detail.field.url': 'URL do site',
  'detail.field.notes': 'Notas',
  'detail.field.cardholder': 'Titular',
  'detail.field.cardNumber': 'Número do cartão',
  'detail.field.expiry': 'Validade',
  'detail.field.cvv': 'CVV / CVC',
  'detail.field.apiKey': 'Chave de API',
  'detail.field.keyId': 'ID da chave / Header',
  'detail.field.endpoint': 'Endpoint',
  'detail.field.content': 'Conteúdo',

  // Formulários e tipos de entrada
  'entry.newTitle': 'Nova entrada.',
  'entry.editTitle': 'Editar entrada.',
  'entry.demoTag': 'Cofre demo',
  'entry.demoNotice':
    'Use apenas dados fictícios. As alterações somem ao recarregar a página.',
  'entry.titleLabel': 'Título da entrada',
  'entry.titlePlaceholder': 'Nomeie sua entrada',
  'entry.typeLegend': 'Tipo de entrada',
  'entry.type.login': 'Login',
  'entry.type.note': 'Nota',
  'entry.type.card': 'Cartão',
  'entry.type.api_key': 'Chave API',
  'entry.metadata': 'Metadados',
  'entry.favorited': 'Favoritada',
  'entry.markFavorite': 'Marcar como favorita',
  'entry.saveError': 'Não foi possível salvar esta entrada. Tente novamente.',
  'entry.saveChangesError':
    'Não foi possível salvar suas alterações. Tente novamente.',
  'entry.unavailableEdit':
    'Esta entrada não pode ser editada porque o conteúdo está indisponível.',
  'entry.saveChanges': 'Salvar alterações',
  'entry.addEntry': 'Adicionar entrada',
  'entry.usernameLabel': 'Usuário ou e-mail',
  'entry.usernamePlaceholder': 'nome@exemplo.com',
  'entry.passwordLabel': 'Senha',
  'entry.passwordPlaceholder': 'Senha da conta',
  'entry.showPassword': 'Mostrar senha',
  'entry.hidePassword': 'Ocultar senha',
  'entry.urlLabel': 'URL do site',
  'entry.urlPlaceholder': 'https://exemplo.com',
  'entry.urlOptionalPlaceholder': 'https://exemplo.com (opcional)',
  'entry.bankUrlOptionalPlaceholder': 'https://banco.exemplo.com (opcional)',
  'entry.notesLabel': 'Notas',
  'entry.notesLoginPlaceholder': 'Informações extras ou notas opcionais',
  'entry.contentLabel': 'Conteúdo',
  'entry.contentPlaceholder': 'Conteúdo secreto',
  'entry.cardholderLabel': 'Nome do titular',
  'entry.cardholderPlaceholder': 'Nome impresso no cartão',
  'entry.cardNumberLabel': 'Número do cartão',
  'entry.expiryLabel': 'Validade (MM/AA)',
  'entry.cvvLabel': 'CVV / CVC',
  'entry.showCvv': 'Mostrar CVV',
  'entry.hideCvv': 'Ocultar CVV',
  'entry.cardNotesPlaceholder': 'CEP de cobrança, senha ou observações',
  'entry.apiKeyLabel': 'Chave de API / token',
  'entry.showApiKey': 'Mostrar chave de API',
  'entry.hideApiKey': 'Ocultar chave de API',
  'entry.keyIdLabel': 'ID da chave / Header',
  'entry.keyIdPlaceholder': 'ex.: Authorization: Bearer ou AKIA...',
  'entry.endpointLabel': 'Endpoint / URL',
  'entry.endpointPlaceholder': 'https://api.exemplo.com (opcional)',
  'entry.apiNotesPlaceholder': 'Escopos, expiração ou notas de rotação',

  // Ícones
  'icons.legend': 'Ícone',
  'icons.auto': 'Automático',
  'icons.lock': 'Cadeado',
  'icons.key': 'Chave',
  'icons.note': 'Nota',
  'icons.mail': 'E-mail',
  'icons.card': 'Cartão',
  'icons.github': 'GitHub',
  'icons.stripe': 'Stripe',
  'icons.vercel': 'Vercel',
  'icons.terminal': 'Terminal',
  'icons.figma': 'Figma',
  'icons.wifi': 'Wi-Fi',
  'icons.editTitle': 'Alterar ícone.',
  'icons.saveError': 'Não foi possível salvar este ícone. Tente novamente.',
  'icons.saveIcon': 'Salvar ícone',

  // Editor de tags
  'tags.added.one': '{count} adicionada',
  'tags.added.other': '{count} adicionadas',
  'tags.optional': 'Opcional',
  'tags.removeAria': 'Remover tag {tag}',
  'tags.placeholder': 'Adicionar tag (ex.: trabalho)',
  'tags.newTagAria': 'Nova tag',
  'tags.addAria': 'Adicionar tag',
  'tags.add': 'Adicionar',
  'tags.suggestedAria': 'Tags sugeridas',

  // Modal de exclusão
  'delete.title': 'Excluir entrada?',
  'delete.body':
    'Isso excluirá permanentemente {target} do seu cofre. Esta ação não pode ser desfeita.',
  'delete.error': 'Não foi possível excluir esta entrada. Tente novamente.',
  'delete.deleting': 'Excluindo…',
  'delete.confirm': 'Excluir entrada',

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
  'generator.metaDescription':
    'Gere senhas fortes e aleatórias no seu navegador. Apenas suas preferências são salvas.',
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
  'landing.nav.mainAria': 'Navegação principal',
  'landing.nav.openMenu': 'Abrir menu',
  'landing.nav.closeMenu': 'Fechar menu',
  'landing.nav.features': 'Recursos',
  'landing.nav.demo': 'Demo',
  'landing.nav.architecture': 'Arquitetura',
  'landing.nav.generator': 'Gerador',
  'landing.nav.security': 'Segurança',
  'landing.nav.faq': 'FAQ',
  'landing.nav.accessVault': 'Acessar cofre',
  'landing.footer.generator': 'Gerador de senhas',
  'landing.footer.apiDocs': 'Docs da API',
  'landing.footer.backToTop': 'Voltar ao topo',
  'landing.motion': 'Animação',
  'landing.motionPause': 'Pausar animação de {subject}',
  'landing.motionPlay': 'Reproduzir animação de {subject}',
  'landing.vault3dPause': 'Pausar animação 3D',
  'landing.vault3dPlay': 'Reproduzir animação 3D',
  'landing.vault3dPlayLabel': 'Ativar 3D',

  'landing.hero.label': 'Cofre de senhas zero-knowledge',
  'landing.hero.line1a': 'Seus',
  'landing.hero.line1b': 'segredos.',
  'landing.hero.line2a': 'Suas',
  'landing.hero.line2b': 'chaves.',
  'landing.hero.copy1':
    'Guarde senhas, chaves de API e notas em um único cofre privado.',
  'landing.hero.copy2': 'Tudo é criptografado no seu dispositivo.',
  'landing.hero.howItWorks': 'Como funciona',

  'landing.features.aria': 'Recursos do cofre',
  'landing.features.tag': 'Recursos',
  'landing.features.subject': 'ícone de recurso',
  'landing.features.0.title': 'Zero knowledge',
  'landing.features.0.desc':
    'A chave do seu cofre fica no seu dispositivo. O servidor armazena suas entradas sem conseguir lê-las.',
  'landing.features.1.title': 'Criptografia dupla',
  'landing.features.1.desc':
    'Seu navegador criptografa cada entrada. O servidor adiciona uma segunda camada com outra chave antes de salvar.',
  'landing.features.2.title': 'Recuperação de conta',
  'landing.features.2.desc':
    'Esqueceu sua senha? Use sua chave pessoal de recuperação para retomar o acesso ao cofre.',

  'landing.demo.tag': 'Demo interativa',
  'landing.demo.title': 'Por dentro do cofre.',
  'landing.demo.intro1': 'Pesquise, revele ou adicione uma entrada de exemplo.',
  'landing.demo.intro2':
    'Sem precisar de conta. Tudo volta ao inicial ao recarregar.',
  'landing.demo.import': 'Importar',
  'landing.demo.export': 'Exportar',
  'landing.demo.reset': 'Resetar demo',
  'landing.demo.useInDemo': 'Usar na demo',
  'landing.demo.sample.stripe.title': 'Chave de API Stripe',
  'landing.demo.sample.codes.title': 'Códigos de recuperação',
  'landing.demo.sample.codes.body':
    'Códigos de exemplo\nPINE-0462\nLAKE-9273\nMINT-2051',
  'landing.demo.sample.note.title': 'Nota privada',
  'landing.demo.sample.note.body':
    'Armário 24 do estúdio\nCombinação de exemplo 14-36-09',
  'landing.demo.deleteConfirm': 'Remover “{title}” desta demonstração?',

  'landing.arch.tag': 'Arquitetura',
  'landing.arch.title': 'Como funciona.',
  'landing.arch.subject': 'diagrama',
  'landing.arch.0.title': 'Desbloqueie seu cofre',
  'landing.arch.0.desc':
    'Seu navegador usa sua senha mestra para desbloquear a chave do cofre. Clique em Criptografar para ver o que acontece ao salvar uma senha de Wi-Fi.',
  'landing.arch.0.action': 'Criptografar',
  'landing.arch.1.title': 'Criptografe no dispositivo',
  'landing.arch.1.desc':
    'Seu navegador usa a chave do cofre para criptografar “Studio Wi-Fi” e a senha. O servidor recebe apenas os dados cifrados.',
  'landing.arch.1.action': 'Armazenar',
  'landing.arch.2.title': 'Adicione uma segunda camada',
  'landing.arch.2.desc':
    'O servidor criptografa novamente a entrada com uma chave separada. O banco guarda as duas camadas juntas.',
  'landing.arch.2.action': 'Abrir',
  'landing.arch.3.title': 'Abra novamente',
  'landing.arch.3.desc':
    'O servidor remove a camada dele e devolve a entrada cifrada. Seu navegador usa sua chave para revelar a senha original.',
  'landing.arch.3.action': 'Repetir',
  'landing.arch.forgotSummary': 'Esqueceu sua senha mestra?',
  'landing.arch.forgotBody':
    'Use a chave de recuperação salva no cadastro para destravar uma cópia da chave do cofre no navegador. Guarde em lugar seguro, separado do cofre.',
  'landing.arch.sampleLabel': 'Exemplo / {target}',
  'landing.arch.stepSr': 'Passo {step}. {title}. {desc}',
  'landing.arch.layer.server': 'Servidor',
  'landing.arch.layer.serverDetail': 'Camada 02',
  'landing.arch.layer.browser': 'Navegador',
  'landing.arch.layer.browserDetail': 'Camada 01',
  'landing.arch.layer.entry': 'Sua entrada',
  'landing.arch.layer.entryDetail': 'Texto plano',

  'landing.gen.tag': 'Gerador de senhas',
  'landing.gen.title': 'Gere uma senha.',
  'landing.gen.intro1': 'Seu navegador gera a senha localmente.',
  'landing.gen.intro2': 'O Lock Room nunca envia nem salva.',

  'landing.sec.tag': 'Segurança',
  'landing.sec.title1': 'O que podemos ver.',
  'landing.sec.title2': 'O que não podemos.',
  'landing.sec.visibleTitle': 'Visível ao Lock Room',
  'landing.sec.visibleDesc':
    'Armazenamos seu nome e e-mail. Também vemos quantas entradas você tem e quando elas são criadas ou atualizadas.',
  'landing.sec.encryptedTitle': 'Criptografado no seu dispositivo',
  'landing.sec.encryptedDesc':
    'Seu navegador cifra cada título, ícone e segredo antes do envio. Não conseguimos ler suas senhas, chaves de API ou notas pelos dados armazenados.',
  'landing.sec.masterTitle': 'E a minha senha mestra?',
  'landing.sec.masterDesc':
    'Contas novas e atualizadas usam OPAQUE para autenticar sem enviar sua senha mestra ao servidor. Contas antigas continuam enviando até você atualizar.',
  'landing.sec.switchAria': 'Ver dados de exemplo',
  'landing.sec.yourBrowser': 'Seu navegador',
  'landing.sec.ourServer': 'Nosso servidor',
  'landing.sec.sampleTag': 'Exemplo',
  'landing.sec.sampleServer':
    'O servidor recebe o título e o conteúdo criptografados.',
  'landing.sec.sampleBrowser':
    'Seu navegador mostra a entrada depois que você desbloqueia o cofre.',
  'landing.sec.encryptedSr': 'Criptografado',
  'landing.sec.field.email': 'E-mail da conta',
  'landing.sec.field.entryId': 'ID da entrada',
  'landing.sec.field.created': 'Criada em',
  'landing.sec.field.title': 'Título',
  'landing.sec.field.content': 'Conteúdo',
  'landing.sec.specs': 'Especificações do cofre',
  'landing.sec.viewSource': 'Ver código no GitHub',
  'landing.sec.spec.0.label': 'Criptografia das entradas',
  'landing.sec.spec.0.value': 'AES-256-GCM',
  'landing.sec.spec.1.label': 'Camadas de criptografia',
  'landing.sec.spec.1.value': 'Navegador + servidor',
  'landing.sec.spec.2.label': 'Tamanho do IV',
  'landing.sec.spec.2.value': '96 bits',
  'landing.sec.spec.3.label': 'Tag de autenticação',
  'landing.sec.spec.3.value': '128 bits',
  'landing.sec.spec.4.label': 'Login de contas novas e atualizadas',
  'landing.sec.spec.4.value': 'OPAQUE',
  'landing.sec.spec.5.label': 'Proteção da chave do cofre com OPAQUE',
  'landing.sec.spec.5.value': 'HKDF-SHA256 + AES-256-GCM',
  'landing.sec.spec.6.label': 'Verificação da chave de recuperação',
  'landing.sec.spec.6.value': 'Hash SHA-256',
  'landing.sec.spec.7.label': 'Metadados de sessão',
  'landing.sec.spec.7.value': 'Sub-rede IP e hash do user agent',
  'landing.sec.spec.8.label': 'Derivação de chave legada',
  'landing.sec.spec.8.value': 'PBKDF2-SHA256 · 600.000 iterações',

  'landing.faq.tag': 'FAQ',
  'landing.faq.title1': 'Antes de',
  'landing.faq.title2': 'trancar tudo.',
  'landing.faq.0.q': 'E se eu esquecer minha senha mestra?',
  'landing.faq.0.a1': 'Abra a ',
  'landing.faq.0.link': 'recuperação de conta',
  'landing.faq.0.a2':
    ' e informe seu e-mail e chave de recuperação. Você poderá definir uma nova senha mestra mantendo suas entradas. Se baixou a chave no cadastro, procure por ',
  'landing.faq.1.q': 'E se eu perder minha chave de recuperação?',
  'landing.faq.1.a1': 'Se lembrar sua senha mestra, faça login e altere-a em ',
  'landing.faq.1.strong': 'Configurações → Segurança',
  'landing.faq.1.a2':
    ' para gerar uma nova chave de recuperação. Salve a nova chave e aguarde a confirmação antes de descartar a antiga. Se perder tanto a senha quanto a chave de recuperação, não conseguimos restaurar o acesso ao cofre.',
  'landing.faq.2.q': 'O Lock Room consegue ler minhas senhas salvas?',
  'landing.faq.2.a1':
    'Seu navegador criptografa títulos e conteúdos antes de enviar. Os dados salvos sozinhos não revelam suas senhas. Conseguimos ver dados da conta e datas das entradas. ',
  'landing.faq.2.link': 'Compare o que seu navegador e nosso servidor veem',
  'landing.faq.3.q': 'Posso abrir meu cofre em outro dispositivo?',
  'landing.faq.3.a':
    'Sim. Entre com o mesmo e-mail e senha mestra no outro dispositivo. Seu navegador baixa as entradas cifradas e as desbloqueia localmente.',
  'landing.faq.4.q': 'Onde meu cofre fica armazenado?',
  'landing.faq.4.a':
    'A versão hospedada armazena as entradas criptografadas em um banco PostgreSQL no servidor. Se rodar sua própria instância, elas ficam no banco que você configurar.',
  'landing.faq.5.q': 'Posso exportar meu cofre?',
  'landing.faq.5.a':
    'Sim. Você pode exportar seu cofre descriptografado localmente em JSON em Configurações → Exportar cofre, ou importar de JSON do Lock Room, Bitwarden CSV e Chrome CSV. O arquivo da chave de recuperação não inclui suas entradas.',
  'landing.faq.6.q': 'E se o Lock Room ficar fora do ar?',
  'landing.faq.6.a':
    'Você precisa do servidor para entrar e baixar as entradas. Se o serviço hospedado encerrar permanentemente, a chave de recuperação sozinha não recria o cofre. Mantenha um backup separado e seguro das informações essenciais.',
  'landing.faq.7.q': 'O Lock Room é open source?',
  'landing.faq.7.a1': 'Sim. Você pode auditar o frontend e a API no ',
  'landing.faq.7.link': 'repositório no GitHub',
  'landing.faq.7.a2':
    '. O README traz instruções para rodar sua própria instância.',

  'install.title': 'Aplicativo',
  'install.description': 'Abre o Lock Room em uma janela própria.',
  'install.action': 'Instalar app',
  'install.dismiss': 'Ocultar atalho de instalação',
  'install.homeScreenSteps':
    'No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.',
  'install.dockSteps':
    'No macOS Sonoma 14 ou posterior, abra o Safari e selecione Arquivo → Adicionar ao Dock. Se a opção não aparecer, verifique a versão do macOS.',
  'install.failed':
    'Não foi possível abrir a instalação. Procure a opção de instalar no menu do navegador.',

  'landing.cta.title': 'Mantenha seus segredos seus.',
}
