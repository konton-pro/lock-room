import { randomBytes } from 'node:crypto'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import server from './dist/server/server.js'

const CSP_NONCE_HEADER = 'x-csp-nonce'
const apiOrigin = process.env.VITE_API_URL
  ? new URL(process.env.VITE_API_URL).origin
  : ''

const contentSecurityPolicy = (nonce) =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval'`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    `connect-src 'self' ${apiOrigin}`.trim(),
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'cross-origin-opener-policy': 'same-origin',
}

const app = new Hono()

app.use('*', async (c, next) => {
  const nonce = randomBytes(16).toString('base64')
  c.set('cspNonce', nonce)
  await next()
  c.res.headers.set('content-security-policy', contentSecurityPolicy(nonce))
  for (const [name, value] of Object.entries(SECURITY_HEADERS))
    c.res.headers.set(name, value)
})

app.use('*', serveStatic({ root: './dist/client' }))
app.use('*', (c) => {
  const headers = new Headers(c.req.raw.headers)
  headers.set(CSP_NONCE_HEADER, c.get('cspNonce'))
  return server.fetch(new Request(c.req.raw, { headers, duplex: 'half' }))
})

serve({
  fetch: app.fetch,
  port: parseInt(process.env.PORT || '3000', 10),
})
