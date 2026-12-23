import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  AUTO_LOCK_STORAGE_KEY,
  DEFAULT_AUTO_LOCK_MINUTES,
  getWarningLeadMs,
  loadAutoLockMinutes,
  subscribeAutoLockMinutes,
} from '@/lib/auto-lock'
import type { AutoLockMinutes } from '@/lib/auto-lock'
import { vaultKeyStore } from '@/stores/vault-key-store'

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'wheel',
  'focus',
] as const

const subscribeVaultUnlocked = (listener: () => void) =>
  vaultKeyStore.subscribe(listener)
const getVaultUnlocked = () => vaultKeyStore.getKey() !== null
const getServerVaultUnlocked = () => false

const subscribeAutoLock = (listener: () => void) => {
  const unsubscribeLocal = subscribeAutoLockMinutes(listener)
  if (typeof window === 'undefined') return unsubscribeLocal
  const onStorage = (event: StorageEvent) => {
    if (event.key === AUTO_LOCK_STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    unsubscribeLocal()
    window.removeEventListener('storage', onStorage)
  }
}

const getAutoLockSnapshot = (): AutoLockMinutes =>
  typeof window === 'undefined'
    ? DEFAULT_AUTO_LOCK_MINUTES
    : loadAutoLockMinutes()
const getServerAutoLockSnapshot = (): AutoLockMinutes =>
  DEFAULT_AUTO_LOCK_MINUTES

type Options = {
  onLock: () => void
  timeoutMinutes?: AutoLockMinutes
  enabled?: boolean
}

export function useAutoLock({ onLock, timeoutMinutes, enabled }: Options) {
  const unlockedFromStore = useSyncExternalStore(
    subscribeVaultUnlocked,
    getVaultUnlocked,
    getServerVaultUnlocked,
  )
  const storedMinutes = useSyncExternalStore(
    subscribeAutoLock,
    getAutoLockSnapshot,
    getServerAutoLockSnapshot,
  )

  const active =
    (enabled ?? unlockedFromStore) && (timeoutMinutes ?? storedMinutes) > 0
  const minutes = timeoutMinutes ?? storedMinutes

  const [warning, setWarning] = useState(false)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)

  const onLockRef = useRef(onLock)
  onLockRef.current = onLock

  const warningRef = useRef(false)
  const deadlineRef = useRef(0)
  const lastActivityRef = useRef(0)
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearTimers = useCallback(() => {
    if (warningTimerRef.current !== null) {
      clearTimeout(warningTimerRef.current)
      warningTimerRef.current = null
    }
    if (lockTimerRef.current !== null) {
      clearTimeout(lockTimerRef.current)
      lockTimerRef.current = null
    }
    if (countdownRef.current !== null) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }
  }, [])

  const triggerLock = useCallback(() => {
    clearTimers()
    warningRef.current = false
    setWarning(false)
    setRemainingSeconds(null)
    onLockRef.current()
  }, [clearTimers])

  const enterWarning = useCallback((deadline: number) => {
    warningRef.current = true
    setWarning(true)
    const updateRemaining = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemainingSeconds(left)
    }
    updateRemaining()
    if (countdownRef.current !== null) clearInterval(countdownRef.current)
    countdownRef.current = setInterval(updateRemaining, 1000)
  }, [])

  const scheduleFromNow = useCallback(
    (timeoutMs: number) => {
      clearTimers()
      const now = Date.now()
      const deadline = now + timeoutMs
      const warningLeadMs = getWarningLeadMs(timeoutMs)
      const warningDelay = Math.max(0, timeoutMs - warningLeadMs)

      lastActivityRef.current = now
      deadlineRef.current = deadline
      warningRef.current = false
      setWarning(false)
      setRemainingSeconds(null)

      warningTimerRef.current = setTimeout(() => {
        warningTimerRef.current = null
        enterWarning(deadline)
      }, warningDelay)

      lockTimerRef.current = setTimeout(() => {
        lockTimerRef.current = null
        triggerLock()
      }, timeoutMs)
    },
    [clearTimers, enterWarning, triggerLock],
  )

  useEffect(() => {
    if (!active) {
      clearTimers()
      warningRef.current = false
      setWarning(false)
      setRemainingSeconds(null)
      return
    }

    const timeoutMs = minutes * 60_000
    const warningLeadMs = getWarningLeadMs(timeoutMs)
    scheduleFromNow(timeoutMs)

    const handleActivity = () => {
      const now = Date.now()
      const elapsed = now - lastActivityRef.current
      if (elapsed >= timeoutMs) {
        triggerLock()
        return
      }
      if (warningRef.current) return
      if (elapsed >= timeoutMs - warningLeadMs) {
        enterWarning(deadlineRef.current)
        return
      }
      vaultKeyStore.touchActivity(now)
      scheduleFromNow(timeoutMs)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleActivity()
      } else {
        vaultKeyStore.touchActivity(lastActivityRef.current, true)
      }
    }

    const handlePageHide = () => {
      vaultKeyStore.touchActivity(lastActivityRef.current, true)
    }

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true })
    }
    window.addEventListener('pagehide', handlePageHide)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearTimers()
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity)
      }
      window.removeEventListener('pagehide', handlePageHide)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [active, minutes, clearTimers, enterWarning, scheduleFromNow, triggerLock])

  const stayUnlocked = useCallback(() => {
    if (!active) return
    vaultKeyStore.touchActivity(Date.now(), true)
    scheduleFromNow(minutes * 60_000)
  }, [active, minutes, scheduleFromNow])

  return {
    active,
    warning,
    remainingSeconds,
    timeoutMinutes: minutes,
    stayUnlocked,
    lockNow: triggerLock,
  }
}
