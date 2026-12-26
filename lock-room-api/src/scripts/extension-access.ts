import { pool } from "@database/connection";
import { extensionRepository } from "@modules/extension/extension.repository";

const USAGE = "Usage: bun run extension:access <grant|revoke> <email>";

const [action, email] = process.argv.slice(2);

const run = async () => {
  if (!email || (action !== "grant" && action !== "revoke")) return USAGE;
  const accountId = await extensionRepository.findAccountId(email);
  if (!accountId) return `No account uses ${email}`;
  if (action === "grant") {
    await extensionRepository.grantByHand(accountId);
    return `${email} can use the extension`;
  }
  await extensionRepository.revoke(accountId);
  return `${email} can no longer use the extension`;
};

console.log(await run());
await pool.end();
