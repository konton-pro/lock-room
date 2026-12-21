import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const checkName = 'PR title'
const types = [
  'feat',
  'fix',
  'build',
  'chore',
  'ci',
  'docs',
  'perf',
  'refactor',
  'revert',
  'style',
  'test',
]

export function parseTitle(title) {
  const match =
    /^([a-z]+)(?:\(([a-zA-Z0-9][a-zA-Z0-9._/-]*)\))?(!)?: (\S.*)$/.exec(
      title.trimEnd(),
    )
  if (!match || !types.includes(match[1])) return
  const [, type, scope, breaking, summary] = match
  const level = breaking ? 'major' : { feat: 'minor', fix: 'patch' }[type]
  return { type, scope, summary, level }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const parsed = parseTitle(readFileSync(0, 'utf8'))
  if (!parsed) {
    console.error(
      '::error title=Título de PR inválido::Use tipo(escopo): descrição. Exemplos: fix(front): corrige a cópia, feat: adiciona busca, feat(api)!: altera a resposta. Tipos aceitos: ' +
        types.join(', ') +
        '.',
    )
    process.exitCode = 1
  } else {
    console.log(
      'Título válido. ' +
        (parsed.level ? 'Release ' + parsed.level : 'Sem release'),
    )
  }
}
