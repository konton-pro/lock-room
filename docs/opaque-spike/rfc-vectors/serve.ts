import { fileURLToPath } from "node:url";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const [
  realWasm = here("./out/opaque-ke-4.0.1-vectors.wasm"),
  mutatedWasm = here("./out/opaque-ke-4.0.1-mutated-control.wasm"),
] = process.argv.slice(2);
const routes: Record<string, [string, string]> = {
  "/": [here("./vectors.html"), "text/html"],
  "/wasi-shim.js": [here("./wasi-shim.js"), "text/javascript"],
  "/real.wasm": [realWasm!, "application/wasm"],
  "/mutated.wasm": [mutatedWasm!, "application/wasm"],
};

Bun.serve({
  port: 5175,
  hostname: "127.0.0.1",
  fetch(request) {
    const route = routes[new URL(request.url).pathname];
    if (!route) return new Response("not found", { status: 404 });
    return new Response(Bun.file(route[0]), {
      headers: { "content-type": route[1], "cache-control": "no-store" },
    });
  },
});
console.log("RFC vector page on http://127.0.0.1:5175");
