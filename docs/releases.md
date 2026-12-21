# Releases do Lock Room

O frontend e a API seguem a mesma versão. Para publicar, use um título de PR que indique o impacto da mudança e faça o merge em `master`. O escopo entre parênteses é opcional.

| Exemplo de título | A partir de 2.1.0 |
| --- | --- |
| `fix(front): corrige a cópia no Firefox` | 2.1.1 |
| `feat(api): permite exportar entradas` | 2.2.0 |
| `feat(api)!: altera o formato de exportação` | 3.0.0 |
| `ci: ajusta os testes` | Sem release |

O check obrigatório **PR title** valida o título ao abrir, editar, reabrir ou atualizar o PR e ao solicitar revisão de um rascunho. Para corrigir uma falha, edite o título no GitHub. Não é necessário um novo commit.

Use `tipo(escopo): descrição`, com um espaço após os dois-pontos e uma descrição não vazia. Os tipos aceitos são `feat`, `fix`, `build`, `chore`, `ci`, `docs`, `perf`, `refactor`, `revert`, `style` e `test`. O escopo pode conter letras, números, pontos, hífens, barras e sublinhados e deve começar com uma letra ou um número.

Qualquer tipo com `!` imediatamente antes de `:` indica uma mudança incompatível. Sem esse sinal, só `feat` e `fix` geram uma versão. Commits diretos em `master` não definem o incremento.

## Notas para quem usa o produto

Por padrão, cada item usa o título do PR sem o prefixo. Se o título estiver em inglês ou for técnico, inclua uma frase em português na descrição do PR. Por exemplo, para um PR sobre a demonstração do cofre, inclua o trecho abaixo.

```markdown
## Notas da versão

Experimente o cofre com dados fictícios antes de criar uma conta.
```

A primeira linha de texto abaixo desse cabeçalho substitui o título nas notas. A release agrupa mudanças incompatíveis, novidades e correções, com links para os PRs e para a comparação entre versões.

## Publicação e recuperação

O workflow [Release](../.github/workflows/release.yml) consulta os PRs integrados desde a última tag e usa o maior incremento pendente. Assim, merges próximos podem sair em uma única release.

1. Confere a versão nos dois `package.json` e no `package-lock.json` do frontend.
2. Atualiza os três arquivos em um commit `chore(release): vX.Y.Z`. Envia o commit e a tag anotada juntos, sem sobrescrever referências. A tag aponta para o commit de versionamento.
3. Publica a GitHub Release com o texto salvo na tag.

O workflow usa o `GITHUB_TOKEN` do repositório. A regra de `master` exige o check `PR title` do GitHub Actions, inclusive em pushes diretos. Para validar o título `chore(release)` do commit de versão, o bot usa uma branch temporária `automation/version-<sha>`, registra o resultado no commit e remove a branch após a tentativa de publicação. O workflow de PR tem acesso somente de leitura.

Se a publicação falhar, abra **Actions → Release → Run workflow**, selecione `master` e execute. Se o envio da tag já tiver ocorrido, a automação recupera as notas para concluir a publicação. Se outro merge tiver chegado antes do envio, a próxima execução recalcula a versão. Não mova tags publicadas.

Para validar sem publicar, rode `node --test .github/scripts/release.test.mjs` com Node.js 22 ou superior e Git. Os testes usam um remoto local temporário e simulam a API do GitHub.
