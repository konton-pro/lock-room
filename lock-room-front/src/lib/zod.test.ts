import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const evaluate = vi.fn(() => {
  throw new EvalError('Blocked by the CSP')
})

beforeEach(() => {
  vi.stubGlobal('Function', new Proxy(Function, { construct: evaluate }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('validates without evaluating code, which the CSP blocks', async () => {
  const { registerSchema } = await import('@/hooks/use-register-form')
  const valid = {
    name: 'Ada',
    email: 'ada@example.com',
    password: 'long-enough',
    confirmPassword: 'long-enough',
  }

  expect(registerSchema.safeParse(valid).success).toBe(true)
  expect(
    registerSchema.safeParse({ ...valid, confirmPassword: 'other' }).success,
  ).toBe(false)
  expect(evaluate).not.toHaveBeenCalled()
})
