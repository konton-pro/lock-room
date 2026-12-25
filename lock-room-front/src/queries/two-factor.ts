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

export const twoFactorMutations = {
  setup: () => ({
    mutationFn: async (password: string) =>
      startTwoFactorSetup(await confirmPassword(password)),
  }),
  enable: () => ({ mutationFn: (code: string) => enableTwoFactor(code) }),
  replaceCodes: () => ({
    mutationFn: (code: string) => replaceBackupCodes(code),
  }),
  disable: () => ({ mutationFn: (code: string) => disableTwoFactor(code) }),
}
