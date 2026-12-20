import { beforeAll, describe, expect, it } from "bun:test";
import * as opaque from "@serenity-kit/opaque";

type KeyStretching = NonNullable<
  opaque.client.FinishRegistrationParams["keyStretching"]
>;

const FAST_KSF: KeyStretching = {
  "argon2id-custom": { iterations: 1, memory: 8, parallelism: 1 },
};

const flipLastByte = (encoded: string) => {
  const bytes = Buffer.from(encoded, "base64url");
  bytes[bytes.length - 1]! ^= 0x01;
  return bytes.toString("base64url");
};

const register = (
  serverSetup: string,
  userIdentifier: string,
  password: string,
  keyStretching: KeyStretching = FAST_KSF,
) => {
  const { clientRegistrationState, registrationRequest } =
    opaque.client.startRegistration({ password });
  const { registrationResponse } = opaque.server.createRegistrationResponse({
    serverSetup,
    userIdentifier,
    registrationRequest,
  });
  return opaque.client.finishRegistration({
    clientRegistrationState,
    registrationResponse,
    password,
    keyStretching,
  });
};

const startLogin = (
  serverSetup: string,
  userIdentifier: string,
  registrationRecord: string | null,
  password: string,
  keyStretching: KeyStretching = FAST_KSF,
) => {
  const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
    password,
  });
  const { loginResponse, serverLoginState } = opaque.server.startLogin({
    serverSetup,
    userIdentifier,
    registrationRecord,
    startLoginRequest,
  });
  const clientResult = opaque.client.finishLogin({
    clientLoginState,
    loginResponse,
    password,
    keyStretching,
  });
  return { clientResult, serverLoginState, loginResponse };
};

const timed = <T>(run: () => T) => {
  const started = performance.now();
  const value = run();
  return { value, ms: Math.round(performance.now() - started) };
};

describe("OPAQUE spike (@serenity-kit/opaque 1.1.0 on Bun)", () => {
  let serverSetup: string;
  const userIdentifier = "user-cuid-0001";
  const password = "correct horse battery staple ✓ ação";

  beforeAll(async () => {
    await opaque.ready;
    serverSetup = opaque.server.createSetup();
  });

  it("completes registration and login with matching keys", () => {
    const registration = register(serverSetup, userIdentifier, password);
    const { clientResult, serverLoginState } = startLogin(
      serverSetup,
      userIdentifier,
      registration.registrationRecord,
      password,
    );
    expect(clientResult).toBeDefined();
    const { sessionKey } = opaque.server.finishLogin({
      serverLoginState,
      finishLoginRequest: clientResult!.finishLoginRequest,
    });

    expect(sessionKey).toBe(clientResult!.sessionKey);
    expect(clientResult!.exportKey).toBe(registration.exportKey);
    expect(clientResult!.exportKey).not.toBe(clientResult!.sessionKey);
    expect(Buffer.from(registration.exportKey, "base64url")).toHaveLength(64);
    expect(clientResult!.serverStaticPublicKey).toBe(
      opaque.server.getPublicKey(serverSetup),
    );
  });

  it("keeps the export key stable across logins and fresh per session", () => {
    const { registrationRecord, exportKey } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const first = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    ).clientResult!;
    const second = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    ).clientResult!;

    expect(first.exportKey).toBe(exportKey);
    expect(second.exportKey).toBe(exportKey);
    expect(first.sessionKey).not.toBe(second.sessionKey);
  });

  it("gives a different export key to a new registration of the same password", () => {
    const a = register(serverSetup, userIdentifier, password);
    const b = register(serverSetup, userIdentifier, password);
    expect(a.exportKey).not.toBe(b.exportKey);
  });

  it("rejects a wrong password on the client before KE3 exists", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const { clientResult } = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      "wrong password",
    );
    expect(clientResult).toBeUndefined();
  });

  it("answers an unknown account with a same-size fake response", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const real = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    );
    const fake = startLogin(serverSetup, "nobody", null, password);

    expect(fake.clientResult).toBeUndefined();
    expect(fake.loginResponse.length).toBe(real.loginResponse.length);
  });

  it("fails when the login is bound to another account identifier", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const { clientResult } = startLogin(
      serverSetup,
      "another-user",
      registrationRecord,
      password,
    );
    expect(clientResult).toBeUndefined();
  });

  it("fails when the server setup changes (lost or rotated secret)", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const { clientResult } = startLogin(
      opaque.server.createSetup(),
      userIdentifier,
      registrationRecord,
      password,
    );
    expect(clientResult).toBeUndefined();
  });

  it("fails when the client uses different key stretching parameters", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const { clientResult } = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
      { "argon2id-custom": { iterations: 2, memory: 8, parallelism: 1 } },
    );
    expect(clientResult).toBeUndefined();
  });

  it("rejects a replayed KE3 against a new server state", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const first = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    );
    const second = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    );

    expect(() =>
      opaque.server.finishLogin({
        serverLoginState: second.serverLoginState,
        finishLoginRequest: first.clientResult!.finishLoginRequest,
      }),
    ).toThrow();
  });

  it("rejects a tampered KE3 and a tampered KE2", () => {
    const { registrationRecord } = register(
      serverSetup,
      userIdentifier,
      password,
    );
    const login = startLogin(
      serverSetup,
      userIdentifier,
      registrationRecord,
      password,
    );
    expect(() =>
      opaque.server.finishLogin({
        serverLoginState: login.serverLoginState,
        finishLoginRequest: flipLastByte(
          login.clientResult!.finishLoginRequest,
        ),
      }),
    ).toThrow();

    const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
      password,
    });
    const { loginResponse } = opaque.server.startLogin({
      serverSetup,
      userIdentifier,
      registrationRecord,
      startLoginRequest,
    });
    expect(
      opaque.client.finishLogin({
        clientLoginState,
        loginResponse: flipLastByte(loginResponse),
        password,
        keyStretching: FAST_KSF,
      }),
    ).toBeUndefined();
  });

  it("does not expose the password or export key in protocol messages", () => {
    const registration = register(serverSetup, userIdentifier, password);
    const { clientResult, loginResponse } = startLogin(
      serverSetup,
      userIdentifier,
      registration.registrationRecord,
      password,
    );
    const wire = [
      registration.registrationRecord,
      loginResponse,
      clientResult!.finishLoginRequest,
    ].join("|");
    const exportKeyHex = Buffer.from(
      registration.exportKey,
      "base64url",
    ).toString("hex");

    expect(wire).not.toContain(password);
    expect(wire).not.toContain(registration.exportKey);
    expect(
      [
        registration.registrationRecord,
        loginResponse,
        clientResult!.finishLoginRequest,
      ].some((message) =>
        Buffer.from(message, "base64url")
          .toString("hex")
          .includes(exportKeyHex),
      ),
    ).toBe(false);
  });

  it("reports timings for each key stretching profile", () => {
    const profiles: Record<string, KeyStretching> = {
      "memory-constrained": "memory-constrained",
      "rfc-recommended": "rfc-recommended",
    };
    const report: Record<string, Record<string, number>> = {};
    for (const [name, keyStretching] of Object.entries(profiles)) {
      const registration = timed(() =>
        register(serverSetup, userIdentifier, password, keyStretching),
      );
      const login = timed(() =>
        startLogin(
          serverSetup,
          userIdentifier,
          registration.value.registrationRecord,
          password,
          keyStretching,
        ),
      );
      const finish = timed(() =>
        opaque.server.finishLogin({
          serverLoginState: login.value.serverLoginState,
          finishLoginRequest: login.value.clientResult!.finishLoginRequest,
        }),
      );
      expect(login.value.clientResult).toBeDefined();
      report[name] = {
        registerMs: registration.ms,
        loginRoundTripMs: login.ms,
        serverFinishMs: finish.ms,
      };
    }
    const serverOnly = timed(() => {
      for (let i = 0; i < 50; i += 1) {
        const { startLoginRequest } = opaque.client.startLogin({ password });
        opaque.server.startLogin({
          serverSetup,
          userIdentifier,
          registrationRecord: null,
          startLoginRequest,
        });
      }
    });
    console.log(
      JSON.stringify(
        { ...report, serverStartLoginAvgMs: serverOnly.ms / 50 },
        null,
        2,
      ),
    );
  }, 120_000);
});
