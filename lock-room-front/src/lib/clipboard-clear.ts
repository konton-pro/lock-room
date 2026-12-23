export const CLIPBOARD_CLEAR_DELAY_MS = 20_000

let clearTimer: ReturnType<typeof setTimeout> | null = null
let lastCopiedValue: string | null = null

const getClipboard = () =>
  typeof navigator !== 'undefined' ? navigator.clipboard : undefined

async function clearIfStillMatching(expected: string): Promise<boolean> {
  const clipboard = getClipboard()
  if (
    !clipboard ||
    typeof clipboard.readText !== 'function' ||
    typeof clipboard.writeText !== 'function'
  ) {
    return false
  }

  try {
    const current = await clipboard.readText()
    if (current !== expected) return false
    await clipboard.writeText('')
    return true
  } catch {
    // Clipboard read/write may be blocked when unfocused or denied by user;
    // never overwrite unknown clipboard content.
    return false
  }
}

export function cancelScheduledClipboardClear(): void {
  if (clearTimer !== null) {
    clearTimeout(clearTimer)
    clearTimer = null
  }
  lastCopiedValue = null
}

export async function clearCopiedClipboardNow(): Promise<boolean> {
  const expected = lastCopiedValue
  cancelScheduledClipboardClear()
  if (expected === null) return false
  return clearIfStillMatching(expected)
}

export function scheduleClipboardClear(
  copiedValue: string,
  delayMs = CLIPBOARD_CLEAR_DELAY_MS,
): void {
  if (clearTimer !== null) {
    clearTimeout(clearTimer)
    clearTimer = null
  }
  lastCopiedValue = copiedValue
  clearTimer = setTimeout(() => {
    clearTimer = null
    if (lastCopiedValue !== copiedValue) return
    lastCopiedValue = null
    void clearIfStillMatching(copiedValue)
  }, delayMs)
}

export async function copySecretToClipboard(
  value: string,
  delayMs = CLIPBOARD_CLEAR_DELAY_MS,
): Promise<void> {
  const clipboard = getClipboard()
  if (!clipboard || typeof clipboard.writeText !== 'function') {
    throw new Error('Clipboard API unavailable')
  }
  await clipboard.writeText(value)
  scheduleClipboardClear(value, delayMs)
}
