import { and, eq, gt, isNotNull } from "drizzle-orm";
import { db } from "@database/index";
import { twoFactor } from "@schema/two-factor.schema";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import type { SessionClient } from "@schema/user-sessions.schema";
import type { MasterKeyData, SessionInput } from "@modules/auth/auth.types";

import { UnauthorizedException } from "@exceptions/unauthorized.exception";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type User = typeof users.$inferSelect;

export const credentialOf = (user: User) =>
  user.authVersion === 2 ? (user.opaqueRecord ?? "") : (user.password ?? "");

export async function lockAccount(
  tx: Transaction,
  cuid: string,
  sessionIdHash: string,
) {
  const [user] = await tx
    .select()
    .from(users)
    .where(eq(users.cuid, cuid))
    .for("update");
  if (!user) throw new UnauthorizedException("Invalid session");
  const [session] = await tx
    .select({ id: userSessions.id })
    .from(userSessions)
    .where(
      and(
        eq(userSessions.sessionIdHash, sessionIdHash),
        eq(userSessions.userId, user.id),
        gt(userSessions.expiresAt, new Date()),
      ),
    )
    .for("update");
  if (!session) throw new UnauthorizedException("Invalid session");
  return user;
}

export const authRepository = {
  findByEmail: async (email: string) => {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user ?? null;
  },

  findByCuid: async (cuid: string) => {
    const [user] = await db.select().from(users).where(eq(users.cuid, cuid));
    return user ?? null;
  },

  findById: async (id: number) => {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user ?? null;
  },

  create: async (
    name: string,
    email: string,
    hashedPassword: string,
    masterKeyData: MasterKeyData,
  ) => {
    const [user] = await db
      .insert(users)
      .values({ name, email, password: hashedPassword, ...masterKeyData })
      .returning();
    return user;
  },

  createSession: (session: SessionInput) =>
    db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.cuid, session.userCuid))
        .for("update");
      if (
        !user ||
        !session.verifiedHash ||
        credentialOf(user) !== session.verifiedHash
      )
        throw new UnauthorizedException("Invalid credentials");
      if (!session.codeVerified) {
        // Two-factor may have been turned on after the password was checked.
        const [enabled] = await tx
          .select({ userId: twoFactor.userId })
          .from(twoFactor)
          .where(
            and(eq(twoFactor.userId, user.id), isNotNull(twoFactor.enabledAt)),
          );
        if (enabled) throw new UnauthorizedException("Sign in again");
      }
      await tx
        .delete(userSessions)
        .where(
          and(
            eq(userSessions.userId, user.id),
            eq(userSessions.client, session.client),
          ),
        );
      await tx.insert(userSessions).values({
        userId: user.id,
        client: session.client,
        sessionIdHash: session.sessionIdHash,
        ipSubnet: session.ipSubnet,
        userAgentHash: session.userAgentHash,
        expiresAt: session.expiresAt,
      });
    }),

  findActiveSessionByHash: async (
    sessionIdHash: string,
    client: SessionClient,
    now: Date,
  ) => {
    const [session] = await db
      .select()
      .from(userSessions)
      .where(
        and(
          eq(userSessions.sessionIdHash, sessionIdHash),
          eq(userSessions.client, client),
          gt(userSessions.expiresAt, now),
        ),
      );

    return session ?? null;
  },

  touchSessionByHash: async (sessionIdHash: string, expiresAt: Date) => {
    await db
      .update(userSessions)
      .set({ expiresAt, updatedAt: new Date() })
      .where(eq(userSessions.sessionIdHash, sessionIdHash));
  },

  deleteSessionByHash: async (sessionIdHash: string) => {
    await db
      .delete(userSessions)
      .where(eq(userSessions.sessionIdHash, sessionIdHash));
  },
};
