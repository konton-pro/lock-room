import {
  getRecoveryStatus,
  verifyRecoveryKey,
  resetWithRecoveryKey,
} from '@/services/recovery'
import type { VerifyRecoveryPayload, ResetRecoveryPayload } from '@/types/recovery'

export const recoveryQueries = {
  status: () => ({
    queryKey: ['recovery', 'status'] as const,
    queryFn: getRecoveryStatus,
  }),
}

export const recoveryMutations = {
  verify: () => ({
    mutationFn: (payload: VerifyRecoveryPayload) => verifyRecoveryKey(payload),
  }),
  reset: () => ({
    mutationFn: (payload: ResetRecoveryPayload) => resetWithRecoveryKey(payload),
  }),
}
