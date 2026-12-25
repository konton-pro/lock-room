import { confirmPassword } from '@/lib/opaque-reauth'
import {
  disableTwoFactor,
  enableTwoFactor,
  getTwoFactorStatus,
  replaceBackupCodes,
  startTwoFactorSetup,
} from '@/services/two-factor'

export const twoFactorQueries = {
  status: () => ({
    queryKey: ['two-factor', 'status'] as const,
    queryFn: getTwoFactorStatus,
  }),
}

// These carry the password, the secret or codes, so none may outlive its use.
const gcTime = 0

export const twoFactorMutations = {
  setup: () => ({
    gcTime,
    mutationFn: async (password: string) =>
      startTwoFactorSetup(await confirmPassword(password)),
  }),
  enable: () => ({
    gcTime,
    mutationFn: (code: string) => enableTwoFactor(code),
  }),
  replaceCodes: () => ({
    gcTime,
    mutationFn: (code: string) => replaceBackupCodes(code),
  }),
  disable: () => ({
    gcTime,
    mutationFn: (code: string) => disableTwoFactor(code),
  }),
}
