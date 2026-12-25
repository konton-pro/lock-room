import { expect } from "bun:test";
import { randomBytes } from "node:crypto";
import * as opaque from "@serenity-kit/opaque";
import { app } from "@/index";

export const keyStretching = {
  "argon2id-custom": { iterations: 1, memory: 8, parallelism: 1 },
} as const;
export const encoded = (n: number) => randomBytes(n).toString("base64");
export const hex = () => randomBytes(32).toString("hex");
let host = 10;
export const nextHost = () => host++;

export const client = (ip = `198.51.100.${nextHost()}`) => {
  let cookie = "";
  const post = async (path: string, body: unknown) => {
    const res = await app.handle(
      new Request("http://localhost" + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
          "user-agent": "lock-room-tests/1.0",
          ...(cookie && { cookie }),
        },
        body: JSON.stringify(body),
      }),
    );
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0] ?? "";
    return res;
  };
  return {
    post,
    useCookie: (value: string) => (cookie = value),
    cookie: () => cookie,
    ip,
  };
};

export const credential = (registrationRecord: string) => ({
  registrationRecord,
  wrappedVaultKey: encoded(80),
  wrappedVaultKeyIv: encoded(12),
});

export const recovery = () => ({
  recoveryEncryptedPayload: encoded(64),
  recoveryIv: encoded(12),
  recoveryTag: encoded(16),
});

export const register = async (
  api: ReturnType<typeof client>,
  email: string,
  password: string,
) => {
  const { clientRegistrationState, registrationRequest } =
    opaque.client.startRegistration({ password });
  const start = await api.post("/v2/auth/register/start", {
    email,
    registrationRequest,
  });
  expect(start.status).toBe(200);
  const { flowId, accountId, registrationResponse } = await start.json();
  const { registrationRecord, exportKey } = opaque.client.finishRegistration({
    clientRegistrationState,
    registrationResponse,
    password,
    keyStretching,
  });
  const body = {
    flowId,
    name: "Ada",
    ...credential(registrationRecord),
    ...recovery(),
    recoveryKeyHash: hex(),
  };
  const finish = await api.post("/v2/auth/register/finish", body);
  return { finish, accountId, exportKey, body };
};

export const login = async (
  api: ReturnType<typeof client>,
  email: string,
  password: string,
) => {
  const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
    password,
  });
  const start = await api.post("/v2/auth/login/start", {
    email,
    startLoginRequest,
  });
  const started = await start.json();
  if (started.legacy) return { legacy: true as const };
  const result = opaque.client.finishLogin({
    clientLoginState,
    loginResponse: started.loginResponse,
    password,
    keyStretching,
  });
  const finishLoginRequest =
    result?.finishLoginRequest ??
    opaque.client.startLogin({ password }).startLoginRequest;
  const finish = await api.post("/v2/auth/login/finish", {
    flowId: started.flowId,
    finishLoginRequest,
  });
  return {
    legacy: false as const,
    clientAccepted: !!result,
    exportKey: result?.exportKey,
    finish,
    replay: () =>
      api.post("/v2/auth/login/finish", {
        flowId: started.flowId,
        finishLoginRequest,
      }),
  };
};
