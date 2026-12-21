import { fileURLToPath } from "node:url";

const LIB_PATH = fileURLToPath(
  new URL(
    "../../lock-room-api/node_modules/@serenity-kit/opaque/esm/index.js",
    import.meta.url,
  ),
);
const PAGE_PATH = fileURLToPath(new URL("./index.html", import.meta.url));
const HOST = process.env.SPIKE_HOST ?? "127.0.0.1";
const PORT = Number(process.env.SPIKE_PORT ?? 5174);

const opaque = await import(LIB_PATH);
await opaque.ready;
const serverSetup = opaque.server.createSetup();
const records = new Map<string, string>();
const loginStates = new Map<string, { state: string; expiresAt: number }>();
const wireLog: string[] = [];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

Bun.serve({
  port: PORT,
  hostname: HOST,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/") return new Response(Bun.file(PAGE_PATH));
    if (url.pathname === "/opaque.js")
      return new Response(Bun.file(LIB_PATH), {
        headers: { "content-type": "text/javascript" },
      });
    if (url.pathname === "/server-public-key")
      return json({ key: opaque.server.getPublicKey(serverSetup) });
    if (url.pathname === "/wire-log") return json(wireLog);
    if (request.method !== "POST")
      return new Response("not found", { status: 404 });

    const raw = await request.text();
    wireLog.push(`${url.pathname} ${raw}`);
    const body = JSON.parse(raw);

    if (url.pathname === "/register/start")
      return json(
        opaque.server.createRegistrationResponse({
          serverSetup,
          userIdentifier: body.userIdentifier,
          registrationRequest: body.registrationRequest,
        }),
      );
    if (url.pathname === "/register/finish") {
      records.set(body.userIdentifier, body.registrationRecord);
      return json({ ok: true });
    }
    if (url.pathname === "/login/start") {
      const { loginResponse, serverLoginState } = opaque.server.startLogin({
        serverSetup,
        userIdentifier: body.userIdentifier,
        registrationRecord: records.get(body.userIdentifier) ?? null,
        startLoginRequest: body.startLoginRequest,
      });
      const loginId = crypto.randomUUID();
      loginStates.set(loginId, {
        state: serverLoginState,
        expiresAt: Date.now() + 60_000,
      });
      return json({ loginId, loginResponse });
    }
    if (url.pathname === "/login/finish") {
      const pending = loginStates.get(body.loginId);
      loginStates.delete(body.loginId);
      if (!pending || pending.expiresAt < Date.now())
        return json({ ok: false, reason: "expired-or-used" }, 401);
      try {
        const { sessionKey } = opaque.server.finishLogin({
          serverLoginState: pending.state,
          finishLoginRequest: body.finishLoginRequest,
        });
        return json({ ok: true, sessionKeyPrefix: sessionKey.slice(0, 8) });
      } catch {
        return json({ ok: false, reason: "ke3-rejected" }, 401);
      }
    }
    return new Response("not found", { status: 404 });
  },
});

console.log(`OPAQUE browser spike on http://${HOST}:${PORT}`);
