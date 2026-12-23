export const INSTALL_CHANGE = 'lock-room:install-change'

declare global {
  interface Window {
    lockRoomInstall?: {
      available: boolean
      installed: boolean
      request: () => Promise<void>
    }
  }
}

export const INSTALL_INIT_SCRIPT = `(() => {
  if (window.lockRoomInstall) return
  let pending
  function notify() {
    window.dispatchEvent(new Event('${INSTALL_CHANGE}'))
  }
  const state = window.lockRoomInstall = {
    get available() { return !!pending },
    installed: false,
    async request() {
      if (!pending) return
      const invitation = pending
      pending = undefined
      notify()
      await invitation.prompt()
    }
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    pending = event
    notify()
  })
  window.addEventListener('appinstalled', () => {
    state.installed = true
    pending = undefined
    notify()
  })
})()`
