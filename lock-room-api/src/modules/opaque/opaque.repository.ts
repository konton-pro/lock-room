import { and, eq, gt, isNotNull, lt, ne } from "drizzle-orm";
import { db } from "@database/index";
import { users } from "@schema/users.schema";
import { userSessions } from "@schema/user-sessions.schema";
import { recoveryKeys } from "@schema/recovery-keys.schema";
import { opaqueFlows } from "@schema/opaque-flows.schema";
import { twoFactor } from "@schema/two-factor.schema";
import { ConflictException } from "@exceptions/conflict.exception";
import { UnauthorizedException } from "@exceptions/unauthorized.exception";
import { lockAccount } from "@modules/auth/auth.repository";
import {
  OPAQUE_ERRORS,
  OPAQUE_FLOW_TTL_MS,
} from "@modules/opaque/opaque.constants";
import type {
  NewOpaqueFlow,
  OpaqueFlowPurpose,
  WrappedVaultKey,
} from "@modules/opaque/opaque.types";
import type { CreateRecoveryData } from "@modules/recovery/recovery.types";

type FlowScope = { userId: number; sessionIdHash: string };
type RecoveryLayer = Omit<CreateRecoveryData, "userId" | "recoveryKeyHash">;

const expired = () => new UnauthorizedException(OPAQUE_ERRORS.FLOW_EXPIRED);

const activeFlow = (
  id: string,
  purpose: OpaqueFlowPurpose,
  scope?: FlowScope,
) =>
  and(
    eq(opaqueFlows.id, id),
    eq(opaqueFlows.purpose, purpose),
    gt(opaqueFlows.expiresAt, new Date()),
    ...(scope
      ? [
          eq(opaqueFlows.userId, scope.userId),
          eq(opaqueFlows.sessionIdHash, scope.sessionIdHash),
        ]
      : []),
  );

const credentialFields = (input: WrappedVaultKey) => ({
  authVersion: 2,
  opaqueRecord: input.registrationRecord,
  wrappedVaultKey: input.wrappedVaultKey,
  wrappedVaultKeyIv: input.wrappedVaultKeyIv,
  password: null,
  encryptedMasterKey: null,
  masterKeyIv: null,
  masterKeyTag: null,
  masterKeySalt: null,
  pendingPasswordChange: null,
  updatedAt: new Date(),
});

export const opaqueRepository = {
  createFlow: (flow: NewOpaqueFlow) =>
    db.transaction(async (tx) => {
      await tx.delete(opaqueFlows).where(lt(opaqueFlows.expiresAt, new Date()));
      if (flow.userId && flow.purpose !== "login")
        await tx
          .delete(opaqueFlows)
          .where(
            and(
              eq(opaqueFlows.userId, flow.userId),
              eq(opaqueFlows.purpose, flow.purpose),
            ),
          );
      const [created] = await tx
        .insert(opaqueFlows)
        .values({
          ...flow,
          expiresAt: new Date(Date.now() + OPAQUE_FLOW_TTL_MS[flow.purpose]),
        })
        .returning();
      return created!;
    }),

  consumeFlow: async (id: string, purpose: OpaqueFlowPurpose) => {
    const [flow] = await db
      .delete(opaqueFlows)
      .where(activeFlow(id, purpose))
      .returning();
    if (!flow) throw expired();
    return flow;
  },

  findFlow: async (
    id: string,
    purpose: OpaqueFlowPurpose,
    scope?: FlowScope,
  ) => {
    const [flow] = await db
      .select()
      .from(opaqueFlows)
      .where(activeFlow(id, purpose, scope));
    if (!flow) throw expired();
    return flow;
  },

  stageCandidate: async (
    id: string,
    scope: FlowScope,
    input: WrappedVaultKey & { loginState: string },
  ) => {
    const [flow] = await db
      .update(opaqueFlows)
      .set({
        registrationRecord: input.registrationRecord,
        wrappedVaultKey: input.wrappedVaultKey,
        wrappedVaultKeyIv: input.wrappedVaultKeyIv,
        loginState: input.loginState,
      })
      .where(activeFlow(id, "upgrade", scope))
      .returning({ id: opaqueFlows.id });
    if (!flow) throw expired();
  },

  takeLoginState: (id: string, purpose: OpaqueFlowPurpose, scope: FlowScope) =>
    db.transaction(async (tx) => {
      const [flow] = await tx
        .select()
        .from(opaqueFlows)
        .where(
          and(
            activeFlow(id, purpose, scope),
            isNotNull(opaqueFlows.loginState),
          ),
        )
        .for("update");
      if (!flow?.loginState) throw expired();
      await tx
        .update(opaqueFlows)
        .set({ loginState: null })
        .where(eq(opaqueFlows.id, id));
      return { ...flow, loginState: flow.loginState };
    }),

  markVerified: async (id: string) => {
    await db
      .update(opaqueFlows)
      .set({
        verifiedAt: new Date(),
        expiresAt: new Date(Date.now() + OPAQUE_FLOW_TTL_MS.reauth),
      })
      .where(eq(opaqueFlows.id, id));
  },

  findVerifiedReauth: async (id: string, scope: FlowScope) => {
    const [flow] = await db
      .select()
      .from(opaqueFlows)
      .where(
        and(activeFlow(id, "reauth", scope), isNotNull(opaqueFlows.verifiedAt)),
      );
    if (!flow?.baseCredential) throw expired();
    return { ...flow, baseCredential: flow.baseCredential };
  },

  deleteFlow: async (id: string) => {
    await db.delete(opaqueFlows).where(eq(opaqueFlows.id, id));
  },

  createUser: (
    account: { cuid: string; name: string; email: string },
    credential: WrappedVaultKey,
    recovery: Omit<CreateRecoveryData, "userId">,
  ) =>
    db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, account.email));
      if (existing)
        throw new ConflictException(OPAQUE_ERRORS.EMAIL_ALREADY_IN_USE);
      const [user] = await tx
        .insert(users)
        .values({ ...account, ...credentialFields(credential) })
        .onConflictDoNothing()
        .returning();
      if (!user)
        throw new ConflictException(OPAQUE_ERRORS.EMAIL_ALREADY_IN_USE);
      await tx.insert(recoveryKeys).values({ ...recovery, userId: user.id });
      return user;
    }),

  commitUpgrade: (cuid: string, sessionIdHash: string, flowId: string) =>
    db.transaction(async (tx) => {
      const user = await lockAccount(tx, cuid, sessionIdHash);
      const [flow] = await tx
        .select()
        .from(opaqueFlows)
        .where(
          activeFlow(flowId, "upgrade", { userId: user.id, sessionIdHash }),
        )
        .for("update");
      if (
        !flow?.registrationRecord ||
        !flow.wrappedVaultKey ||
        !flow.wrappedVaultKeyIv
      )
        throw expired();
      if (user.authVersion !== 1 || user.password !== flow.baseCredential)
        throw new ConflictException(OPAQUE_ERRORS.VAULT_CHANGED);
      await tx
        .update(users)
        .set(
          credentialFields({
            registrationRecord: flow.registrationRecord,
            wrappedVaultKey: flow.wrappedVaultKey,
            wrappedVaultKeyIv: flow.wrappedVaultKeyIv,
          }),
        )
        .where(eq(users.id, user.id));
      await tx
        .delete(userSessions)
        .where(
          and(
            eq(userSessions.userId, user.id),
            ne(userSessions.sessionIdHash, sessionIdHash),
          ),
        );
      await tx.delete(opaqueFlows).where(eq(opaqueFlows.userId, user.id));
    }),

  commitRecovery: (
    userId: number,
    recoveryKeyHash: string,
    vaultVersion: string | null,
    credential: WrappedVaultKey,
    recovery: RecoveryLayer,
  ) =>
    db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!user || user.vaultVersion !== vaultVersion)
        throw new ConflictException(OPAQUE_ERRORS.VAULT_CHANGED);
      const [updated] = await tx
        .update(recoveryKeys)
        .set({ ...recovery, updatedAt: new Date() })
        .where(
          and(
            eq(recoveryKeys.userId, userId),
            eq(recoveryKeys.recoveryKeyHash, recoveryKeyHash),
          ),
        )
        .returning({ id: recoveryKeys.id });
      if (!updated)
        throw new ConflictException(OPAQUE_ERRORS.INVALID_RECOVERY_KEY);
      await tx
        .update(users)
        .set(credentialFields(credential))
        .where(eq(users.id, userId));
      // The recovery key is the way back in after losing the authenticator.
      await tx.delete(twoFactor).where(eq(twoFactor.userId, userId));
      await tx.delete(userSessions).where(eq(userSessions.userId, userId));
      await tx.delete(opaqueFlows).where(eq(opaqueFlows.userId, userId));
    }),
};
