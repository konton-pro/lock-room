import { WASI } from "node:wasi";
import { readFileSync } from "node:fs";

const [wasmPath, ...testArgs] = process.argv.slice(2);
const wasi = new WASI({
  version: "preview1",
  args: ["opaque-ke-tests", ...testArgs],
  env: { RUST_TEST_THREADS: "1" },
  returnOnExit: true,
});
const module = await WebAssembly.compile(readFileSync(wasmPath!));
const instance = await WebAssembly.instantiate(module, {
  wasi_snapshot_preview1: wasi.wasiImport,
});

let exitCode: number;
try {
  exitCode = wasi.start(instance) ?? 0;
} catch (error) {
  console.log(`[runner] trapped: ${(error as Error).message}`);
  exitCode = 101;
}
console.log(
  `[runner] bun ${Bun.version}: ${exitCode === 0 ? "PASS" : "FAIL"} (exit ${exitCode})`,
);
process.exit(exitCode);
