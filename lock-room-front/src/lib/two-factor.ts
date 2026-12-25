import { HTTPError } from 'ky'
import type { TranslationKey } from '@/lib/i18n'
import { InvalidCredentialsError } from '@/lib/opaque-sign-in'

export const OTP_LENGTH = 6

const normalizeCode = (value: string): string =>
  value.replace(/[\s-]/g, '').toUpperCase()

const isBackupCode = (value: string): boolean =>
  /^[A-Z2-7]{10}$/.test(normalizeCode(value))

/** Six digits from the app, or a ten-character backup code. */
export const isCompleteCode = (value: string): boolean =>
  /^\d{6}$/.test(normalizeCode(value)) || isBackupCode(value)

export const twoFactorErrorKey = (
  error: unknown,
  code: string,
): TranslationKey => {
  if (error instanceof InvalidCredentialsError)
    return 'twoFactor.error.password'
  const status = error instanceof HTTPError ? error.response.status : null
  if (status === 403)
    return isBackupCode(code)
      ? 'twoFactor.error.invalidBackupCode'
      : 'twoFactor.error.invalidCode'
  if (status === 429) return 'twoFactor.error.locked'
  return 'twoFactor.error.failed'
}
