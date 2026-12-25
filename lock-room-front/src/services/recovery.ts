import { http, protectedRouteOptions } from '@/lib/http'
import type {
  RecoveryStatusResponse,
  VerifyRecoveryPayload,
  VerifyRecoveryResponse,
  ResetRecoveryPayload,
} from '@/types/recovery'

export const getRecoveryStatus = (): Promise<RecoveryStatusResponse> =>
  http.get('recovery/status', protectedRouteOptions()).json<RecoveryStatusResponse>()

export const verifyRecoveryKey = (payload: VerifyRecoveryPayload): Promise<VerifyRecoveryResponse> =>
  http.post('recovery/verify', { json: payload }).json<VerifyRecoveryResponse>()

export const resetWithRecoveryKey = (payload: ResetRecoveryPayload): Promise<void> =>
  http.post('recovery/reset', { json: payload }).then(() => undefined)
