// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { disconnectExtension, getExtensionStatus } from '@/services/extension'
import { ExtensionPanel } from './extension-panel'

vi.mock('@/services/extension', () => ({
  disconnectExtension: vi.fn(),
  getExtensionStatus: vi.fn(),
}))
const status = vi.mocked(getExtensionStatus)
const disconnect = vi.mocked(disconnectExtension)

const connected = {
  available: true,
  connected: true,
  connectedAt: '2026-12-20T12:00:00.000Z',
  lastUsedAt: '2026-12-25T12:00:00.000Z',
}
const show = (
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) =>
  render(
    <QueryClientProvider client={client}>
      <ExtensionPanel />
    </QueryClientProvider>,
  )

describe('ExtensionPanel', () => {
  beforeEach(() => void vi.resetAllMocks())
  afterEach(cleanup)

  it('stays hidden while the server accepts no extension', async () => {
    status.mockResolvedValue({ available: false, connected: false })
    const { container } = show()
    await waitFor(() => expect(status).toHaveBeenCalled())
    expect(container.textContent).toBe('')
  })

  it('shows when it was used and disconnects it', async () => {
    status
      .mockResolvedValueOnce(connected)
      .mockResolvedValue({ available: true, connected: false })
    disconnect.mockResolvedValue(undefined)
    show()
    await screen.findByText('Connected')
    expect(screen.getByText(/Last used on Dec 25, 2026/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }))
    await screen.findByText('Extension disconnected.')
    expect(screen.getByText('Not connected')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows a connection made after the dashboard read the status', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 300_000 } },
    })
    client.setQueryData(['extension', 'status'], {
      available: true,
      connected: false,
    })
    status.mockResolvedValue(connected)
    show(client)
    await screen.findByRole('button', { name: 'Disconnect' })
    expect(status).toHaveBeenCalledTimes(1)
  })

  it('reads the status again on coming back from the extension', async () => {
    status
      .mockResolvedValueOnce({ available: true, connected: false })
      .mockResolvedValue(connected)
    show()
    await screen.findByText('Not connected')
    fireEvent.focus(window)
    fireEvent(document, new Event('visibilitychange'))
    await screen.findByText('Connected')
    expect(status).toHaveBeenCalledTimes(2)
  })

  it('says when disconnecting failed and stays connected', async () => {
    status.mockResolvedValue(connected)
    disconnect.mockRejectedValue(new Error('offline'))
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }))
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Couldn’t disconnect',
    )
    expect(screen.getByText('Connected')).toBeTruthy()
  })

  it('offers to retry when the status cannot be read', async () => {
    status.mockRejectedValueOnce(new Error('offline'))
    status.mockResolvedValue(connected)
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    await screen.findByText('Connected')
  })
})
