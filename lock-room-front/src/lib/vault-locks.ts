// Shared by every tab of this browser. Browsers without Web Locks go on
// without them.
const REWRITE = 'lock-room:vault-rewrite'
const BACKFILL = 'lock-room:site-backfill'

const manager = (): LockManager | undefined =>
  typeof navigator === 'undefined'
    ? undefined
    : (navigator as Partial<Navigator>).locks

/** Runs in one tab at a time. Rejects if `signal` aborts before its turn. */
export const inOneTab = async (
  run: () => Promise<void>,
  signal: AbortSignal,
): Promise<void> => {
  const locks = manager()
  await (locks ? locks.request(BACKFILL, { signal }, run) : run())
}

/**
 * Keeps background updates away from the entries until the returned function
 * is called. Waits for one that is already running.
 */
export const pauseBackgroundUpdates = (): Promise<() => void> => {
  const locks = manager()
  if (!locks) return Promise.resolve(() => undefined)
  return new Promise((resolve, reject) => {
    // Shared, so password changes in two tabs do not wait for each other.
    locks
      .request(
        REWRITE,
        { mode: 'shared' },
        () => new Promise<void>((resume) => resolve(resume)),
      )
      .catch(reject)
  })
}

/** Returns false, without running, while background updates are paused. */
export const updateInBackground = async (
  run: () => Promise<void>,
): Promise<boolean> => {
  const locks = manager()
  if (!locks) {
    await run()
    return true
  }
  // Never waits in line, where it would hold up the next password change.
  return locks.request(REWRITE, { ifAvailable: true }, async (lock) => {
    if (lock) await run()
    return !!lock
  })
}
