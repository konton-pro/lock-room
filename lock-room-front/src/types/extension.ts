export type ExtensionStatus = {
  /** Whether this server accepts the browser extension at all. */
  available: boolean
  connected: boolean
  connectedAt?: string
  lastUsedAt?: string
}
