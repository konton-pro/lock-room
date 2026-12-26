import { describe, expect, it } from "bun:test";

const ORIGIN = "moz-extension://lock-room";

const load = async (secret: string) => {
  const script = `
    const { extensionConfig } = await import("./src/configs/extension.config.ts");
    console.log(JSON.stringify(extensionConfig.origins));`;
  const { exitCode, stdout } = await Bun.$`bun -e ${script}`
    .env({
      ...process.env,
      EXTENSION_ORIGINS: ORIGIN,
      EXTENSION_ACCESS_SECRET: secret,
    })
    .quiet()
    .nothrow();
  return { exitCode, origins: JSON.parse(stdout.toString()) as string[] };
};

describe("EXTENSION_ACCESS_SECRET", () => {
  it("curto demais, desliga só a extensão e não impede a API de iniciar", async () => {
    expect(await load("curto")).toEqual({ exitCode: 0, origins: [] });
  });

  it("vazio ou válido, mantém a extensão ligada", async () => {
    for (const secret of ["", "s".repeat(32)])
      expect(await load(secret)).toEqual({ exitCode: 0, origins: [ORIGIN] });
  });
});
