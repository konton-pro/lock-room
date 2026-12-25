import { and, eq, gt } from "drizzle-orm";
import { db } from "@database/index";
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
};
