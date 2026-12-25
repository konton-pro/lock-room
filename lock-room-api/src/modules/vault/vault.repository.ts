import { eq, and, sql } from "drizzle-orm";
import { db } from "@database/index";
import { vault } from "@schema/vault.schema";
import type { CreateVaultData } from "@modules/vault/vault.types";

import { users } from "@schema/users.schema";
import { ConflictException } from "@exceptions/conflict.exception";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// A tab may still hold the old key after another tab changes the password.
export function withVaultVersion<T>(
  cuid: string,
  version: string | null,
  write: (tx: Tx, userId: number) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id, version: users.vaultVersion })
      .from(users)
      .where(eq(users.cuid, cuid))
      .for("share");
    if (!user || user.version !== version)
      throw new ConflictException("Vault changed. Sign in again.");
    return write(tx, user.id);
  });
}

export const vaultRepository = {
  create: ({ userCuid, ...fields }: CreateVaultData, version: string | null) =>
    withVaultVersion(userCuid, version, async (tx, userId) => {
      const [item] = await tx
        .insert(vault)
        .values({ ...fields, userId })
        .returning();
      return item;
    }),

  findByCuid: async (cuid: string) => {
    return (
      (await db.query.vault.findFirst({
        where: (v, { eq }) => eq(v.cuid, cuid),
        with: { user: { columns: { cuid: true } } },
      })) ?? null
    );
  },

  findAllByUserCuid: async (userCuid: string) => {
    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.cuid, userCuid),
      columns: { id: true },
    });
    if (!user) return [];

    return db.query.vault.findMany({
      where: (v, { eq }) => eq(v.userId, user.id),
    });
  },

  removeByCuid: (cuid: string, userCuid: string, version: string | null) =>
    withVaultVersion(userCuid, version, async (tx, userId) => {
      await tx
        .delete(vault)
        .where(and(eq(vault.cuid, cuid), eq(vault.userId, userId)));
    }),

  update: (
    cuid: string,
    userCuid: string,
    fields:
      | (Omit<CreateVaultData, "userCuid" | "clientHeaderIv"> & {
          clientHeaderIv: Buffer;
        })
      | (Pick<
          CreateVaultData,
          "encryptedHeader" | "serverHeaderIv" | "serverHeaderTag"
        > & { clientHeaderIv: Buffer }),
    version: string | null,
    expectedHeaderIv?: Buffer,
  ) =>
    withVaultVersion(userCuid, version, async (tx, userId) => {
      const [updated] = await tx
        .update(vault)
        .set({ ...fields, updatedAt: new Date() })
        .where(
          and(
            eq(vault.cuid, cuid),
            eq(vault.userId, userId),
            // Legacy entries share one IV between header and body.
            expectedHeaderIv &&
              sql`coalesce(${vault.clientHeaderIv}, ${vault.clientIv}) = ${expectedHeaderIv}`,
          ),
        )
        .returning({ cuid: vault.cuid });
      if (!updated && expectedHeaderIv)
        throw new ConflictException("Entry changed. Read it again.");
      return updated ?? null;
    }),
};
