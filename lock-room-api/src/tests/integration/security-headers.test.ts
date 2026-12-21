import { describe, expect, it } from "bun:test";
import { app } from "@/index";
import { parseBody } from "@plugins/infra/logger/logger.helpers";

const jsonRequest = (path: string, body: unknown) =>
  new Request("http://localhost" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("cabeçalhos de segurança e logs", () => {
  it("envia CSP restritiva e cabeçalhos anti-sniff em respostas e erros", async () => {
    for (const res of [
      await app.handle(new Request("http://localhost/vault")),
      await app.handle(jsonRequest("/v2/auth/login/start", {})),
    ]) {
      expect(res.headers.get("content-security-policy")).toContain(
        "default-src 'none'",
      );
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    }
  });

  it("não registra o corpo de rotas de credencial", async () => {
    for (const path of [
      "/v2/auth/register/finish",
      "/v2/auth/login/finish",
      "/v2/recovery/reset/start",
      "/auth/login",
      "/recovery/reset",
    ])
      expect(
        await parseBody(
          jsonRequest(path, {
            password: "secret",
            registrationRecord: "record",
          }),
        ),
      ).toBeNull();
  });

  it("redige campos OPAQUE e de chave em outras rotas", async () => {
    expect(
      await parseBody(
        jsonRequest("/vault", {
          name: "kept",
          registrationRecord: "r",
          finishLoginRequest: "f",
          wrappedVaultKey: "w",
          nested: { startLoginRequest: "s" },
        }),
      ),
    ).toEqual({
      name: "kept",
      registrationRecord: "[redacted]",
      finishLoginRequest: "[redacted]",
      wrappedVaultKey: "[redacted]",
      nested: { startLoginRequest: "[redacted]" },
    });
  });
});
