import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { setTimeout } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

import { checkName, parseTitle } from './pr-title.mjs'

const front = 'lock-room-front/package.json'
const api = 'lock-room-api/package.json'
const lock = 'lock-room-front/package-lock.json'
const levels = ['patch', 'minor', 'major']

export function classify(title) {
  const parsed = parseTitle(title)
  if (parsed?.level) return { level: parsed.level, summary: parsed.summary }
}

export function bump(version, level) {
  const [major, minor, patch] = version.split('.').map(Number)
  switch (level) {
    case 'major':
      return [major + 1, 0, 0].join('.')
    case 'minor':
      return [major, minor + 1, 0].join('.')
    case 'patch':
      return [major, minor, patch + 1].join('.')
    default:
      throw new Error('Unknown release level: ' + level)
  }
}

export function manifests() {
  const paths = [front, api, lock]
  const files = paths.map((path) => JSON.parse(readFileSync(path, 'utf8')))
  const roots = [...files, files[2].packages['']]
  const version = files[0].version
  if (
    !/^\d+\.\d+\.\d+$/.test(version) ||
    roots.some((root) => root.version !== version)
  ) {
    throw new Error(
      'Expected the same stable version in both packages and the npm lockfile',
    )
  }
  return {
    version,
    update(next) {
      for (const root of roots) root.version = next
      for (const [i, path] of paths.entries()) {
        writeFileSync(path, JSON.stringify(files[i], null, 2) + '\n')
      }
    },
  }
}

function notes(repository, previous, tag, changes) {
  const sections = {
    major: 'Mudanças incompatíveis',
    minor: 'Novidades',
    patch: 'Correções',
  }
  const url = 'https://github.com/' + repository
  const paragraphs = []
  for (const [level, heading] of Object.entries(sections)) {
    const items = changes
      .filter((change) => change.level === level)
      .map(({ summary, number }) => {
        // Render PR text as plain text. Do not forward mentions or Markdown links.
        const text = summary
          .replaceAll('@', '@\u200b')
          .replace(/[\\`*_{}[\]()<>~|]/g, '\\$&')
        return (
          '- ' + text + ' ([#' + number + '](' + url + '/pull/' + number + '))'
        )
      })
    if (items.length)
      paragraphs.push('## ' + heading + '\n\n' + items.join('\n'))
  }
  paragraphs.push(
    '[Todas as mudanças](' + url + '/compare/' + previous + '...' + tag + ')',
  )
  return paragraphs.join('\n\n')
}

// Dispatch needs a run ID. The newer API omits merge_commit_sha from
// commit-to-PR lookups, so keep the release endpoints on their existing contract.
export function apiVersion(path) {
  return path.endsWith('/dispatches') ? '2026-03-10' : '2022-11-28'
}

export async function github(path, payload) {
  const url =
    'https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + path
  const response = await fetch(url, {
    method: payload ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': apiVersion(path),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  if (response.status === 404 && path.startsWith('/releases/tags/')) return null
  if (!response.ok) {
    const error = new Error(
      path +
        ' returned HTTP ' +
        response.status +
        ': ' +
        (await response.text()),
    )
    error.status = response.status
    throw error
  }
  return response.json()
}

// GitHub can take a few seconds to expose what it has just accepted.
const pause = () => setTimeout(5_000)
async function retryWhile(pending, action, wait) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await action()
    } catch (error) {
      if (attempt === 6 || !pending(error)) throw error
      console.log('Waiting for GitHub, attempt', attempt)
    }
    await wait()
  }
}

const runNotVisible = (error) => error.status === 404
const checksNotCounted = (error) =>
  /required status checks?\b.*\b(is|are) expected/i.test(error.stderr ?? '')

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim()

async function publish(request, tag) {
  // Keep the exact notes on the tag so a failed API call can be retried.
  const body = git('tag', '--list', tag, '--format=%(contents)')
  if (
    !body.includes('/compare/') ||
    git('log', '-1', '--format=%s', tag) !== 'chore(release): ' + tag
  ) {
    throw new Error('Missing release for an unmanaged tag: ' + tag)
  }
  const release = await request('/releases', {
    tag_name: tag,
    name: 'Lock Room ' + tag,
    body,
  })
  console.log('Published', release.html_url)
}

// GitHub branch rules ignore workflow_dispatch jobs. Report the verified
// results through the Checks API just for the staged release commit.
async function reportQualityChecks(request, run, sha) {
  const { jobs } = await request(
    '/actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs',
  )
  const verified = ['Frontend', 'API'].map((name) => {
    const matches = jobs.filter((job) => job.name === name)
    const job = matches[0]
    const required = ['Lint', 'Typecheck', 'Tests', 'Build']
    if (name === 'API') required.push('Apply migrations to the test database')
    if (
      matches.length !== 1 ||
      job.run_id !== run.id ||
      job.head_sha !== sha ||
      job.status !== 'completed' ||
      job.conclusion !== 'success' ||
      !job.html_url ||
      !required.every((step) =>
        job.steps.some((s) => s.name === step && s.conclusion === 'success'),
      )
    )
      throw new Error('Unverified release job: ' + name)
    return job
  })

  // Verify both before reporting either one.
  for (const job of verified) {
    await request('/check-runs', {
      name: job.name,
      head_sha: sha,
      status: 'completed',
      conclusion: job.conclusion,
      details_url: job.html_url,
      output: {
        title: job.name + ' · release validation',
        summary: '[View the original checks](' + job.html_url + ')',
      },
    })
  }
}

// A push made with GITHUB_TOKEN does not start another push workflow.
// Dispatch the same read-only CI as a PR, against the actual version commit.
export async function runQualityChecks(request, sha, wait = pause) {
  const dispatch = await request('/actions/workflows/quality.yml/dispatches', {
    ref: 'automation/version-' + sha,
  })
  if (!Number.isSafeInteger(dispatch.workflow_run_id))
    throw new Error('Missing quality workflow run ID')
  console.log('Quality checks:', dispatch.html_url)
  const deadline = Date.now() + 20 * 60_000
  while (Date.now() < deadline) {
    const run = await retryWhile(
      runNotVisible,
      () => request('/actions/runs/' + dispatch.workflow_run_id),
      wait,
    )
    if (run.head_sha !== sha)
      throw new Error('Quality checks ran on another commit')
    if (run.status === 'completed') {
      if (run.conclusion !== 'success')
        throw new Error('Quality checks: ' + run.conclusion)
      if (
        run.id !== dispatch.workflow_run_id ||
        !Number.isSafeInteger(run.run_attempt)
      )
        throw new Error('Unverified quality run')
      return reportQualityChecks(request, run, sha)
    }
    await setTimeout(10_000)
  }
  throw new Error('Timed out waiting for release quality checks')
}

async function pushRelease(request, tag, wait) {
  const sha = git('rev-parse', 'HEAD')
  const title = git('log', '-1', '--format=%s')
  if (!parseTitle(title) || title !== 'chore(release): ' + tag)
    throw new Error('Invalid release commit title')
  // Required checks also apply to direct pushes. Expose only the generated
  // version commit to GitHub before reporting its actual title check.
  const staging = 'refs/heads/automation/version-' + sha
  git('push', 'origin', 'HEAD:' + staging)
  try {
    await request('/check-runs', {
      name: checkName,
      head_sha: sha,
      status: 'completed',
      conclusion: 'success',
      output: { title: 'Valid release commit', summary: title },
    })
    await runQualityChecks(request, sha, wait)
    await retryWhile(
      checksNotCounted,
      () =>
        git(
          'push',
          '--atomic',
          'origin',
          'HEAD:refs/heads/master',
          'refs/tags/' + tag,
        ),
      wait,
    )
  } finally {
    // Only remove the temporary ref if it still points to our commit.
    git(
      'push',
      '--force-with-lease=' + staging + ':' + sha,
      'origin',
      ':' + staging,
    )
  }
}

export async function run(repository, request = github, wait = pause) {
  const packages = manifests()
  const previous = 'v' + packages.version
  git('merge-base', '--is-ancestor', 'refs/tags/' + previous, 'HEAD')
  if (!(await request('/releases/tags/' + previous)))
    await publish(request, previous)

  // A queued push can supersede another one. Cover every merge since the tag.
  const commits = git(
    'rev-list',
    '--first-parent',
    '--reverse',
    previous + '..HEAD',
  )
  const changes = []
  for (const sha of commits.split('\n').filter(Boolean)) {
    const prs = await request('/commits/' + sha + '/pulls')
    const pr = prs.find(
      (p) =>
        p.merged_at && p.base.ref === 'master' && p.merge_commit_sha === sha,
    )
    if (!pr) continue
    const change = classify(pr.title)
    if (!change) continue
    const description = /^## Notas da versão[ \t]*\r?\n\s*([^\r\n]+)/im.exec(
      pr.body ?? '',
    )
    if (description && !description[1].startsWith('#'))
      change.summary = description[1].trim()
    changes.push({ ...change, number: pr.number })
  }
  if (!changes.length) {
    console.log('No merged PRs requiring a release since ' + previous)
    return
  }

  const level = levels.findLast((candidate) =>
    changes.some((change) => change.level === candidate),
  )
  const next = bump(packages.version, level)
  const tag = 'v' + next
  packages.update(next)
  git('config', 'user.name', 'github-actions[bot]')
  git(
    'config',
    'user.email',
    '41898282+github-actions[bot]@users.noreply.github.com',
  )
  git('add', '--', front, api, lock)
  git('commit', '-m', 'chore(release): ' + tag)
  git(
    'tag',
    '-a',
    tag,
    '--cleanup=verbatim',
    '-m',
    notes(repository, previous, tag, changes),
  )
  // A concurrent merge must reject both refs. Never move an existing tag.
  await pushRelease(request, tag, wait)
  await publish(request, tag)
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (
    !process.env.GITHUB_TOKEN ||
    !process.env.GITHUB_REPOSITORY ||
    process.env.GITHUB_REF !== 'refs/heads/master'
  ) {
    throw new Error('Release requires GitHub Actions on master')
  }
  await run(process.env.GITHUB_REPOSITORY)
}
