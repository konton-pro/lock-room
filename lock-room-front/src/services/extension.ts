import { http, protectedRouteOptions } from '@/lib/http'
import type { ExtensionStatus } from '@/types/extension'

const PATH = 'v2/auth/extension'

export const getExtensionStatus = () =>
  http.get(PATH, protectedRouteOptions()).json<ExtensionStatus>()

export const disconnectExtension = () =>
  http.delete(PATH, protectedRouteOptions()).then(() => undefined)
