import * as opaque from '@serenity-kit/opaque'

const keyStretching = {
  'argon2id-custom': { memory: 19456, iterations: 2, parallelism: 1 },
} as const

export const opaqueClient = {
  startLogin: async (password: string) => {
    await opaque.ready
    return opaque.client.startLogin({ password })
  },

  finishLogin: async (
    clientLoginState: string,
    loginResponse: string,
    password: string,
  ) => {
    await opaque.ready
    return (
      opaque.client.finishLogin({
        clientLoginState,
        loginResponse,
        password,
        keyStretching,
      }) ?? null
    )
  },

  startRegistration: async (password: string) => {
    await opaque.ready
    return opaque.client.startRegistration({ password })
  },

  finishRegistration: async (
    clientRegistrationState: string,
    registrationResponse: string,
    password: string,
  ) => {
    await opaque.ready
    return opaque.client.finishRegistration({
      clientRegistrationState,
      registrationResponse,
      password,
      keyStretching,
    })
  },
}
