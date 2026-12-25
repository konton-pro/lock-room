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

export type TwoFactorError = {
  key: TranslationKey
  params?: Record<string, number>
}

const lockedError = (seconds: number): TwoFactorError => {
  const minutes = Math.ceil(seconds / 60)
  const hours = Math.ceil(minutes / 60)
  const [unit, count] =
    minutes < 60 ? (['Minutes', minutes] as const) : (['Hours', hours] as const)
  return {
    key: `twoFactor.error.locked${unit}.${count === 1 ? 'one' : 'other'}`,
    params: { count },
  }
}

// Only an account lock says how long it lasts. The per-minute limit does not.
const tooManyRequests = async (error: HTTPError): Promise<TwoFactorError> => {
  const body = await error.response
    .json<{ retryAfterSeconds?: number }>()
    .catch(() => null)
  return body?.retryAfterSeconds
    ? lockedError(body.retryAfterSeconds)
    : { key: 'login.error.rateLimited' }
}

export const toTwoFactorError = async (
  error: unknown,
  code: string,
): Promise<TwoFactorError> => {
  if (error instanceof InvalidCredentialsError)
    return { key: 'twoFactor.error.password' }
  if (error instanceof HTTPError && error.response.status === 429)
    return tooManyRequests(error)
  const status = error instanceof HTTPError ? error.response.status : null
  if (status !== 403) return { key: 'twoFactor.error.failed' }
  return {
    key: isBackupCode(code)
      ? 'twoFactor.error.invalidBackupCode'
      : 'twoFactor.error.invalidCode',
  }
}
