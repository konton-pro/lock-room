import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  inOneTab,
  pauseBackgroundUpdates,
  updateInBackground,
} from './vault-locks'

type Mode = 'shared' | 'exclusive'
type Options = { mode?: Mode; ifAvailable?: boolean; signal?: AbortSignal }

/** Queues like the browser: in order, and shared holders overlap. */
const fakeLocks = () => {
  const held: Array<{ name: string; mode: Mode }> = []
  const queue: Array<{ name: string; mode: Mode; start: () => void }> = []
  const free = (name: string, mode: Mode) =>
    !held.some((l) => l.name === name && [l.mode, mode].includes('exclusive'))
  const next = () => {
    for (const waiting of [...queue]) {
      const first = queue.find((l) => l.name === waiting.name)
      if (first !== waiting || !free(waiting.name, waiting.mode)) continue
      queue.splice(queue.indexOf(waiting), 1)
      waiting.start()
    }
  }
  const request = async (name: string, options: Options, run: unknown) => {
    const { mode = 'exclusive', ifAvailable, signal } = options
    const callback = run as (lock: object | null) => unknown
    if (ifAvailable && !free(name, mode)) return callback(null)
    await new Promise<void>((resolve, reject) => {
      const start = () => {
        held.push({ name, mode })
        resolve()
      }
      const entry = { name, mode, start }
      signal?.addEventListener('abort', () => {
        if (queue.includes(entry)) queue.splice(queue.indexOf(entry), 1)
        reject(signal.reason as Error)
      })
      queue.push(entry)
      next()
    })
    try {
      return await callback({ name })
    } finally {
      held.splice(
        held.findIndex((l) => l.name === name && l.mode === mode),
        1,
      )
      next()
    }
  }
  return { request }
}

const deferred = () => {
  let end = () => {}
  const promise = new Promise<void>((resolve) => (end = resolve))
  return { promise, end }
}

describe('vault locks', () => {
  beforeEach(() => vi.stubGlobal('navigator', { locks: fakeLocks() }))
  afterEach(() => vi.unstubAllGlobals())

  it('waits for a running update, then keeps new ones away until resumed', async () => {
    const running = deferred()
    const update = updateInBackground(() => running.promise)
    let paused = false
    const pause = pauseBackgroundUpdates().then((resume) => {
      paused = true
      return resume
    })
    await new Promise((resolve) => setTimeout(resolve))
    expect(paused).toBe(false)
    running.end()
    expect(await update).toBe(true)

    const resume = await pause
    const run = vi.fn(() => Promise.resolve())
    expect(await updateInBackground(run)).toBe(false)
    // A password change in another tab does not have to wait.
    const resumeOther = await pauseBackgroundUpdates()
    resume()
    await new Promise((resolve) => setTimeout(resolve))
    expect(await updateInBackground(run)).toBe(false)
    expect(run).not.toHaveBeenCalled()
    resumeOther()
    await new Promise((resolve) => setTimeout(resolve))
    expect(await updateInBackground(run)).toBe(true)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('runs in one tab at a time and leaves the line when aborted', async () => {
    const first = deferred()
    const running = inOneTab(() => first.promise, new AbortController().signal)
    const second = vi.fn(() => Promise.resolve())
    const waiting = inOneTab(second, new AbortController().signal)
    const closing = new AbortController()
    const third = vi.fn(() => Promise.resolve())
    const closed = inOneTab(third, closing.signal)
    closing.abort()
    await expect(closed).rejects.toThrow()
    expect(second).not.toHaveBeenCalled()
    first.end()
    await Promise.all([running, waiting])
    expect(second).toHaveBeenCalledTimes(1)
    expect(third).not.toHaveBeenCalled()
  })

  it('still works in a browser without Web Locks', async () => {
    vi.stubGlobal('navigator', {})
    const run = vi.fn(() => Promise.resolve())
    ;(await pauseBackgroundUpdates())()
    expect(await updateInBackground(run)).toBe(true)
    await inOneTab(run, new AbortController().signal)
    expect(run).toHaveBeenCalledTimes(2)
  })
})
