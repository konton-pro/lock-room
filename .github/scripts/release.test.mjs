import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  apiVersion,
  classify,
  bump,
  github,
  manifests,
  run,
  runQualityChecks,
} from './release.mjs'

import { parseTitle, checkName } from './pr-title.mjs'

test('use the run-ID API for dispatch without dropping merge_commit_sha from PR lookups', () => {
  assert.equal(
    apiVersion('/actions/workflows/quality.yml/dispatches'),
    '2026-03-10',
  )
  assert.equal(apiVersion('/commits/abc/pulls'), '2022-11-28')
})

test('title validation and release levels share the same convention', () => {
  for (const title of [
    'feat: nova tela',
    'fix(front): ajustes',
    'build(deps-dev): bump packages',
    'refactor(api/v2)!: muda o formato',
    'chore(release): v2.1.0',
    'docs: instruções',
    'ci: configura workflow',
    'perf: otimiza',
    'style: spacing',
    'test: cenários',
    'revert: desfaz',
  ]) {
    assert.ok(parseTitle(title), title)
    assert.equal(parseTitle(title).level, classify(title)?.level)
  }
  for (const title of [
    'featt: typo',
    'Fix: texto',
    'feat(): vazio',
    'fix( ): espaço',
    'fix(api) : título',
    'feat!(): descrição',
    'docs:',
    'feat:   ',
    'texto sem tipo',
    'fix:sem espaço',
    'feat: a\nb',
  ]) {
    assert.equal(parseTitle(title), undefined, title)
  }
  const workflow = readFileSync('.github/workflows/pr-title.yml', 'utf8')
  assert.ok(
    workflow.includes('name: ' + checkName + '\n') ||
      workflow.includes('name: ' + checkName + '\r\n'),
  )
})

test('package versions match and stable SemVer rolls over', () => {
  manifests()
  for (const [title, expected] of [
    ['fix(front): ajustes', '2.1.6'],
    ['feat: nova tela', '2.2.0'],
    ['feat(api)!: mudou', '3.0.0'],
    ['refactor!: remove endpoint', '3.0.0'],
  ])
    assert.equal(bump('2.1.5', classify(title).level), expected)
  for (const title of [
    'docs: test',
    'ci: release',
    'fix typo!',
    'chore(release): v3.0.0',
  ]) {
    assert.equal(classify(title), undefined)
  }
})

test('a failed run or a different version commit must block the release', async () => {
  for (const [head_sha, conclusion, message] of [
    ['expected', 'failure', /Quality checks: failure/],
    ['expected', 'cancelled', /Quality checks: cancelled/],
    ['other', 'success', /another commit/],
  ]) {
    const request = async (path) =>
      path.endsWith('/dispatches')
        ? { workflow_run_id: 123 }
        : { head_sha, status: 'completed', conclusion }
    await assert.rejects(runQualityChecks(request, 'expected'), message)
  }
})

function successfulRun(head_sha) {
  return {
    id: 123,
    run_attempt: 2,
    status: 'completed',
    conclusion: 'success',
    head_sha,
  }
}

function qualityJobs(sha) {
  return ['Frontend', 'API'].map((name) => ({
    ...successfulRun(sha),
    name,
    run_id: 123,
    html_url: 'test/jobs/' + name,
    steps: [
      'Lint',
      'Typecheck',
      'Tests',
      'Build',
      'Apply migrations to the test database',
    ].map((name) => ({ name, conclusion: 'success' })),
  }))
}

test('only verified jobs for the exact release commit can satisfy branch rules', async () => {
  for (const mutate of [
    (jobs) => jobs.pop(),
    (jobs) => jobs.push(jobs[0]),
    (jobs) => {
      jobs[1].head_sha = 'other'
    },
    (jobs) => {
      jobs[1].run_id = 99
    },
    (jobs) => {
      jobs[1].conclusion = 'skipped'
    },
    (jobs) => {
      jobs[1].steps[0].conclusion = 'failure'
    },
    (jobs) => {
      jobs[0].steps[1].conclusion = 'skipped'
    },
    (jobs) => jobs[1].steps.pop(),
  ]) {
    const jobs = qualityJobs('expected')
    mutate(jobs)
    const request = async (path) => {
      if (path.endsWith('/dispatches'))
        return { workflow_run_id: 123, html_url: 'test/ci' }
      if (path === '/actions/runs/123') return successfulRun('expected')
      assert.equal(path, '/actions/runs/123/attempts/2/jobs')
      return { jobs }
    }
    await assert.rejects(
      runQualityChecks(request, 'expected'),
      /Unverified release job/,
    )
  }
})

test('wait for a dispatched run that GitHub does not expose yet', async (t) => {
  const responses = [
    [200, { workflow_run_id: 123, html_url: 'test/ci' }],
    [404, { message: 'Not Found' }],
    [404, { message: 'Not Found' }],
    [200, successfulRun('expected')],
    [200, { jobs: qualityJobs('expected') }],
    [201, {}],
    [201, {}],
  ]
  t.mock.method(globalThis, 'fetch', async () => {
    const [status, body] = responses.shift()
    return new Response(JSON.stringify(body), { status })
  })
  let waits = 0
  await runQualityChecks(github, 'expected', async () => void waits++)
  assert.equal(waits, 2)
  assert.equal(responses.length, 0)
})

test('a run that never appears or another API error must block the release', async () => {
  for (const [status, expectedWaits] of [
    [404, 5],
    [500, 0],
    [403, 0],
  ]) {
    let waits = 0
    const request = async (path) => {
      if (path.endsWith('/dispatches')) return { workflow_run_id: 123 }
      throw Object.assign(new Error('HTTP ' + status), { status })
    }
    await assert.rejects(
      runQualityChecks(request, 'expected', async () => void waits++),
      new RegExp('HTTP ' + status),
    )
    assert.equal(waits, expectedWaits)
  }
})

test('a real atomic git push plus a simulated GitHub outage and retry', async (t) => {
  const start = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), 'lock-room-release-'))
  t.after(() => {
    process.chdir(start)
    rmSync(dir, { recursive: true, force: true })
  })
  process.chdir(dir)
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim()
  git('init', '-q', '--bare', '--initial-branch=master', 'remote.git')
  git('init', '-q', '--initial-branch=master', 'work')
  process.chdir('work')
  git('remote', 'add', 'origin', join(dir, 'remote.git'))
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.org')
  const version = '2.1.0'
  for (const folder of ['lock-room-api', 'lock-room-front']) {
    mkdirSync(folder)
    writeFileSync(folder + '/package.json', JSON.stringify({ version }))
  }
  const lock = 'lock-room-front/package-lock.json'
  writeFileSync(
    lock,
    JSON.stringify({
      version,
      packages: { '': { version }, dep: { version: '0.1.0' } },
    }),
  )
  git('add', '.')
  git('commit', '-qm', 'Initial')
  git('tag', 'v2.1.0')
  git('push', '-q', '--tags', 'origin', 'master')
  const pulls = new Map()
  const releases = new Map([['v2.1.0', {}]])
  function merge(title, body = '') {
    git(
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'Merge pull request #' + (pulls.size + 1),
    )
    const sha = git('rev-parse', 'HEAD')
    pulls.set(sha, {
      number: pulls.size + 1,
      title,
      body,
      merged_at: 'now',
      base: { ref: 'master' },
      merge_commit_sha: sha,
    })
  }
  const checks = []
  let offline = true
  async function request(path, payload) {
    if (path.startsWith('/commits/'))
      return [pulls.get(path.split('/')[2])].filter(Boolean)
    if (path.startsWith('/releases/tags/'))
      return releases.get(path.split('/')[3])
    if (path === '/check-runs') {
      checks.push(payload.name)
      if (payload.name !== 'PR title')
        assert.equal(payload.details_url, 'test/jobs/' + payload.name)
      assert.equal(payload.conclusion, 'success')
      assert.equal(payload.head_sha, git('rev-parse', 'HEAD'))
      assert.equal(
        git(
          '--git-dir=../remote.git',
          'rev-parse',
          'refs/heads/automation/version-' + payload.head_sha,
        ),
        payload.head_sha,
      )
      assert.notEqual(
        git('--git-dir=../remote.git', 'rev-parse', 'master'),
        payload.head_sha,
      )
      return {}
    }
    if (path === '/actions/workflows/quality.yml/dispatches') {
      assert.equal(
        payload.ref,
        'automation/version-' + git('rev-parse', 'HEAD'),
      )
      return { workflow_run_id: 123, html_url: 'test/ci' }
    }
    if (path === '/actions/runs/123') {
      return successfulRun(git('rev-parse', 'HEAD'))
    }
    if (path === '/actions/runs/123/attempts/2/jobs') {
      return { jobs: qualityJobs(git('rev-parse', 'HEAD')) }
    }
    assert.equal(path, '/releases')
    if (offline) throw new Error('temporary failure')
    assert.ok(!releases.has(payload.tag_name))
    releases.set(payload.tag_name, payload)
    return { html_url: 'test/' + payload.tag_name }
  }
  // Reject master like the branch rules do, once per line left in the file.
  const rejections = join(dir, 'remote.git', 'rejections')
  writeFileSync(
    join(dir, 'remote.git', 'hooks', 'pre-receive'),
    [
      '#!/bin/sh',
      'while read -r old new ref; do',
      '  if [ "$ref" = refs/heads/master ] && [ -s rejections ]; then',
      '    head -n 1 rejections >&2',
      '    sed 1d rejections > remaining && mv remaining rejections',
      '    exit 1',
      '  fi',
      'done',
      '',
    ].join('\n'),
    { mode: 0o755 },
  )
  const pendingChecks = '- 2 of 3 required status checks are expected.\n'
  let waits = 0
  const execute = () => run('test/lock-room', request, async () => void waits++)
  merge('ci: add workflow')
  await execute()
  assert.equal(manifests().version, '2.1.0')
  merge('fix(front): fix #1')
  merge(
    'feat: add demo',
    '## Notas da versão\r\n\r\nTeste o cofre [demo](x) @team\r\n\r\n## Internal',
  )
  writeFileSync(rejections, pendingChecks.repeat(2))
  await assert.rejects(execute, /temporary failure/)
  assert.equal(waits, 2)
  assert.equal(readFileSync(rejections, 'utf8'), '')
  assert.deepEqual(checks, ['PR title', 'Frontend', 'API'])
  assert.equal(manifests().version, '2.2.0')
  assert.equal(JSON.parse(readFileSync(lock)).packages.dep.version, '0.1.0')
  const head = git('rev-parse', 'HEAD')
  assert.equal(
    git('--git-dir=../remote.git', 'branch', '--list', 'automation/*'),
    '',
  )
  assert.equal(git('--git-dir=../remote.git', 'rev-parse', 'master'), head)
  assert.equal(git('--git-dir=../remote.git', 'rev-parse', 'v2.2.0^{}'), head)
  offline = false
  await execute()
  await execute()
  assert.equal(git('rev-parse', 'HEAD'), head)
  assert.equal(releases.size, 2)
  const notes = releases.get('v2.2.0').body
  assert.match(notes, /## Correções/)
  assert.match(notes, /## Novidades/)
  assert.match(notes, /Teste o cofre/)
  assert.match(notes, /compare\/v2\.1\.0\.\.\.v2\.2\.0/)
  assert.doesNotMatch(notes, /@team|Internal|\[demo\]\(x\)|add workflow/)
  // If master advances just before publication, the tag must not leak out.
  merge('feat(api)!: new API')
  const concurrent = git(
    'commit-tree',
    'HEAD^{tree}',
    '-p',
    head,
    '-m',
    'Another merge',
  )
  git('push', '-q', 'origin', concurrent + ':refs/heads/master')
  await assert.rejects(execute, /git push --atomic/)
  assert.equal(waits, 2)
  assert.equal(git('--git-dir=../remote.git', 'tag', '--list', 'v3.0.0'), '')
  assert.equal(
    git('--git-dir=../remote.git', 'rev-parse', 'master'),
    concurrent,
  )
  assert.equal(releases.size, 2)
  assert.equal(
    git('--git-dir=../remote.git', 'branch', '--list', 'automation/*'),
    '',
  )
  writeFileSync(
    'lock-room-api/package.json',
    JSON.stringify({ version: '2.0.0' }),
  )
  await assert.rejects(execute, /same stable version/)
})
