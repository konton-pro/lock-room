import { and, eq, gt } from "drizzle-orm";
import { db } from "@database/index";
import { extensionAccess } from "@schema/extension-access.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { users } from "@schema/users.schema";

const ofUser = (cuid: string) =>
  and(
    eq(userSessions.client, "extension"),
    eq(
      userSessions.userId,
      db.select({ id: users.id }).from(users).where(eq(users.cuid, cuid)),
    ),
  );

export const extensionRepository = {
  findSession: async (cuid: string) => {
    const [session] = await db
      .select({
        connectedAt: userSessions.createdAt,
        lastUsedAt: userSessions.updatedAt,
      })
      .from(userSessions)
      .where(and(ofUser(cuid), gt(userSessions.expiresAt, new Date())));
    return session ?? null;
  },

  disconnect: async (cuid: string) => {
    await db.delete(userSessions).where(ofUser(cuid));
  },

  hasAccess: async (accountId: string) => {
    const rows = await db
      .select({ accountId: extensionAccess.accountId })
      .from(extensionAccess)
      .where(eq(extensionAccess.accountId, accountId));
    return rows.length > 0;
  },

  findAccountId: async (email: string) => {
    const [user] = await db
      .select({ cuid: users.cuid })
      .from(users)
      .where(eq(users.email, email));
    return user?.cuid ?? null;
  },

  grantByHand: async (accountId: string) => {
    await db
      .insert(extensionAccess)
      .values({ accountId, source: "manual" })
      .onConflictDoUpdate({
        target: extensionAccess.accountId,
        set: { source: "manual" },
      });
  },

  revoke: async (accountId: string) => {
    await db
      .delete(extensionAccess)
      .where(eq(extensionAccess.accountId, accountId));
  },
};
