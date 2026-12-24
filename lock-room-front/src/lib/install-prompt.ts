export const INSTALL_CHANGE = 'lock-room:install-change'

type Invitation = Event & { prompt: () => Promise<unknown> }
export interface Installation {
  readonly available: boolean
  readonly installed: boolean
  readonly failed: boolean
  request: () => Promise<void>
}

declare global {
  interface Window {
    lockRoomInstall?: Installation
  }
}

export function initInstallPrompt() {
  if (window.lockRoomInstall) return () => {}
  let pending: Invitation | undefined
  let installed = false
  let failed = false
  function notify() {
    window.dispatchEvent(new Event(INSTALL_CHANGE))
  }
  function reportFailure() {
    if (pending || installed) return
    failed = true
    notify()
  }
  function capture(event: Event) {
    if (installed) return
    event.preventDefault()
    pending = event as Invitation
    failed = false
    notify()
  }
  function finish() {
    installed = true
    pending = undefined
    notify()
  }
  window.lockRoomInstall = {
    get available() {
      return !!pending
    },
    get installed() {
      return installed
    },
    get failed() {
      return failed
    },
    async request() {
      if (!pending) return
      const invitation = pending
      pending = undefined
      notify()
      try {
        await invitation.prompt()
      } catch {
        reportFailure()
      }
    },
  }
  window.addEventListener('beforeinstallprompt', capture)
  window.addEventListener('appinstalled', finish)
  return () => {
    window.removeEventListener('beforeinstallprompt', capture)
    window.removeEventListener('appinstalled', finish)
    delete window.lockRoomInstall
  }
}
