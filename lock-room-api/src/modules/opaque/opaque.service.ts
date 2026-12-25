import { createId } from "@paralleldrive/cuid2";
import { ConflictException } from "@exceptions/conflict.exception";
import { ForbiddenException } from "@exceptions/forbidden.exception";
import { NotFoundException } from "@exceptions/not-found.exception";
import { UnauthorizedException } from "@exceptions/unauthorized.exception";
import { opaqueServer } from "@plugins/crypto/opaque/opaque.helpers";
import { authRepository, credentialOf } from "@modules/auth/auth.repository";
import { passwordChangeService } from "@modules/auth/password-change.service";
import { recoveryRepository } from "@modules/recovery/recovery.repository";
import { opaqueRepository } from "@modules/opaque/opaque.repository";
import { OPAQUE_ERRORS } from "@modules/opaque/opaque.constants";
import { twoFactorService } from "@modules/two-factor/two-factor.service";
import type {
  ChangePasswordV2,
  RecoveryFinish,
  RegisterFinish,
} from "@modules/opaque/opaque.schema";
import type { RecoveryPayload } from "@modules/opaque/opaque.types";
import type { ServerCrypto } from "@modules/vault/vault.types";

type SessionScope = { cuid: string; sessionIdHash: string };

const invalidCredentials = () =>
  new UnauthorizedException(OPAQUE_ERRORS.INVALID_CREDENTIALS);

const requireUser = async (cuid: string) => {
  const user = await authRepository.findByCuid(cuid);
  if (!user) throw new UnauthorizedException("Invalid session");
  return user;
};

const protectRecovery = (payload: RecoveryPayload, crypto: ServerCrypto) => {
  const layer = crypto.encrypt(
    Buffer.from(payload.recoveryEncryptedPayload, "base64"),
  );
  return {
    encryptedPayload: layer.encrypted,
    serverIv: layer.iv,
    serverTag: layer.tag,
    clientIv: Buffer.from(payload.recoveryIv, "base64"),
    clientTag: Buffer.from(payload.recoveryTag, "base64"),
  };
};

const credentialOfInput = (input: {
  registrationRecord: string;
  wrappedVaultKey: string;
  wrappedVaultKeyIv: string;
}) => ({
  registrationRecord: input.registrationRecord,
  wrappedVaultKey: input.wrappedVaultKey,
  wrappedVaultKeyIv: input.wrappedVaultKeyIv,
});

const signedIn = async (
  userId: number,
  verifiedHash: string,
  codeVerified: boolean,
) => {
  const user = await authRepository.findById(userId);
  if (!user?.wrappedVaultKey || !user.wrappedVaultKeyIv)
    throw invalidCredentials();
  return {
    userCuid: user.cuid,
    verifiedHash,
    codeVerified,
    response: {
      accountId: user.cuid,
      name: user.name,
      vaultVersion: user.vaultVersion,
      wrappedVaultKey: user.wrappedVaultKey,
      wrappedVaultKeyIv: user.wrappedVaultKeyIv,
    },
  };
};

export const opaqueService = {
  registerStart: async (email: string, registrationRequest: string) => {
    if (await authRepository.findByEmail(email))
      throw new ConflictException(OPAQUE_ERRORS.EMAIL_ALREADY_IN_USE);
    const accountId = createId();
    const registrationResponse = opaqueServer.registrationResponse(
      accountId,
      registrationRequest,
    );
    const flow = await opaqueRepository.createFlow({
      purpose: "register",
      accountId,
      email,
    });
    return { flowId: flow.id, accountId, registrationResponse };
  },

  registerFinish: async (input: RegisterFinish, crypto: ServerCrypto) => {
    const flow = await opaqueRepository.consumeFlow(input.flowId, "register");
    const user = await opaqueRepository.createUser(
      { cuid: flow.accountId, name: input.name, email: flow.email ?? "" },
      credentialOfInput(input),
      {
        ...protectRecovery(input, crypto),
        recoveryKeyHash: input.recoveryKeyHash,
      },
    );
    return { id: user.cuid, email: user.email };
  },

  loginStart: async (email: string, startLoginRequest: string) => {
    const user = await authRepository.findByEmail(email);
    if (user?.authVersion === 1) return { legacy: true as const };
    const { loginResponse, serverLoginState } = opaqueServer.startLogin(
      user?.cuid ?? email,
      user?.opaqueRecord ?? null,
      startLoginRequest,
    );
    const flow = await opaqueRepository.createFlow({
      purpose: "login",
      userId: user?.id ?? null,
      accountId: user?.cuid ?? "",
      baseCredential: user ? credentialOf(user) : null,
      loginState: serverLoginState,
    });
    return { legacy: false as const, flowId: flow.id, loginResponse };
  },

  loginFinish: async (flowId: string, finishLoginRequest: string) => {
    const flow = await opaqueRepository.consumeFlow(flowId, "login");
    const verified =
      !!flow.loginState &&
      opaqueServer.finishLogin(flow.loginState, finishLoginRequest);
    if (!verified || !flow.userId || !flow.baseCredential)
      throw invalidCredentials();
    if (await twoFactorService.isEnabled(flow.userId)) {
      const challenge = await opaqueRepository.createFlow({
        purpose: "two-factor",
        userId: flow.userId,
        accountId: flow.accountId,
        baseCredential: flow.baseCredential,
      });
      return { twoFactorRequired: true as const, flowId: challenge.id };
    }
    return {
      twoFactorRequired: false as const,
      ...(await signedIn(flow.userId, flow.baseCredential, false)),
    };
  },

  loginTwoFactor: async (
    flowId: string,
    code: string,
    crypto: ServerCrypto,
  ) => {
    const { userId, baseCredential } = await opaqueRepository.findFlow(
      flowId,
      "two-factor",
    );
    if (!userId || !baseCredential) throw invalidCredentials();
    const failedCodes = await twoFactorService.verify(userId, code, crypto);
    await opaqueRepository.consumeFlow(flowId, "two-factor");
    const session = await signedIn(userId, baseCredential, true);
    return { ...session, response: { ...session.response, failedCodes } };
  },

  upgradeStart: async (scope: SessionScope, registrationRequest: string) => {
    const user = await requireUser(scope.cuid);
    if (user.authVersion !== 1 || !user.password)
      throw new ConflictException(OPAQUE_ERRORS.ALREADY_UPGRADED);
    const registrationResponse = opaqueServer.registrationResponse(
      user.cuid,
      registrationRequest,
    );
    const flow = await opaqueRepository.createFlow({
      purpose: "upgrade",
      userId: user.id,
      accountId: user.cuid,
      sessionIdHash: scope.sessionIdHash,
      baseCredential: user.password,
    });
    return { flowId: flow.id, accountId: user.cuid, registrationResponse };
  },

  upgradeVerify: async (
    scope: SessionScope,
    input: {
      flowId: string;
      registrationRecord: string;
      wrappedVaultKey: string;
      wrappedVaultKeyIv: string;
      startLoginRequest: string;
    },
  ) => {
    const user = await requireUser(scope.cuid);
    const flowScope = { userId: user.id, sessionIdHash: scope.sessionIdHash };
    await opaqueRepository.findFlow(input.flowId, "upgrade", flowScope);
    const { loginResponse, serverLoginState } = opaqueServer.startLogin(
      user.cuid,
      input.registrationRecord,
      input.startLoginRequest,
    );
    await opaqueRepository.stageCandidate(input.flowId, flowScope, {
      ...credentialOfInput(input),
      loginState: serverLoginState,
    });
    return { loginResponse };
  },

  upgradeCommit: async (
    scope: SessionScope,
    flowId: string,
    finishLoginRequest: string,
  ) => {
    const user = await requireUser(scope.cuid);
    const flow = await opaqueRepository.takeLoginState(flowId, "upgrade", {
      userId: user.id,
      sessionIdHash: scope.sessionIdHash,
    });
    if (!opaqueServer.finishLogin(flow.loginState, finishLoginRequest))
      throw new ForbiddenException(OPAQUE_ERRORS.CONFIRMATION_FAILED);
    await opaqueRepository.commitUpgrade(
      scope.cuid,
      scope.sessionIdHash,
      flowId,
    );
  },

  upgradeStatus: async (scope: SessionScope) => {
    const user = await requireUser(scope.cuid);
    return { status: user.authVersion === 2 ? "committed" : "pending" };
  },

  reauthStart: async (scope: SessionScope, startLoginRequest: string) => {
    const user = await requireUser(scope.cuid);
    if (user.authVersion !== 2)
      throw new ConflictException(OPAQUE_ERRORS.NOT_UPGRADED);
    const { loginResponse, serverLoginState } = opaqueServer.startLogin(
      user.cuid,
      user.opaqueRecord,
      startLoginRequest,
    );
    const flow = await opaqueRepository.createFlow({
      purpose: "reauth",
      userId: user.id,
      accountId: user.cuid,
      sessionIdHash: scope.sessionIdHash,
      baseCredential: credentialOf(user),
      loginState: serverLoginState,
    });
    return { flowId: flow.id, loginResponse };
  },

  reauthFinish: async (
    scope: SessionScope,
    input: {
      flowId: string;
      finishLoginRequest: string;
      registrationRequest?: string;
    },
  ) => {
    const user = await requireUser(scope.cuid);
    const flow = await opaqueRepository.takeLoginState(input.flowId, "reauth", {
      userId: user.id,
      sessionIdHash: scope.sessionIdHash,
    });
    if (!opaqueServer.finishLogin(flow.loginState, input.finishLoginRequest)) {
      await opaqueRepository.deleteFlow(flow.id);
      throw new ForbiddenException(OPAQUE_ERRORS.INCORRECT_PASSWORD);
    }
    const registrationResponse =
      input.registrationRequest &&
      opaqueServer.registrationResponse(user.cuid, input.registrationRequest);
    await opaqueRepository.markVerified(flow.id);
    return { reauthId: flow.id, registrationResponse };
  },

  changePasswordPrepare: async (
    scope: SessionScope,
    reauthId: string,
    crypto: ServerCrypto,
  ) => {
    const user = await requireUser(scope.cuid);
    const reauth = await opaqueRepository.findVerifiedReauth(reauthId, {
      userId: user.id,
      sessionIdHash: scope.sessionIdHash,
    });
    return passwordChangeService.prepareVerified(
      scope.cuid,
      scope.sessionIdHash,
      reauth.baseCredential,
      crypto,
    );
  },

  changePassword: async (
    scope: SessionScope,
    input: ChangePasswordV2,
    crypto: ServerCrypto,
  ) => {
    const user = await requireUser(scope.cuid);
    const reauth = await opaqueRepository.findVerifiedReauth(input.reauthId, {
      userId: user.id,
      sessionIdHash: scope.sessionIdHash,
    });
    await passwordChangeService.commitVerified(
      scope.cuid,
      scope.sessionIdHash,
      input,
      {
        verified: reauth.baseCredential,
        fields: {
          opaqueRecord: input.registrationRecord,
          wrappedVaultKey: input.wrappedVaultKey,
          wrappedVaultKeyIv: input.wrappedVaultKeyIv,
        },
        reusesKey: (current) =>
          current.wrappedVaultKey === input.wrappedVaultKey,
      },
      crypto,
    );
    await opaqueRepository.deleteFlow(reauth.id);
  },

  recoveryStart: async (
    email: string,
    recoveryKeyHash: string,
    registrationRequest: string,
  ) => {
    const recovery = await recoveryRepository.findByEmailAndHash(
      email,
      recoveryKeyHash,
    );
    if (!recovery)
      throw new NotFoundException(OPAQUE_ERRORS.INVALID_RECOVERY_KEY);
    const registrationResponse = opaqueServer.registrationResponse(
      recovery.userCuid,
      registrationRequest,
    );
    const flow = await opaqueRepository.createFlow({
      purpose: "recovery",
      userId: recovery.userId,
      accountId: recovery.userCuid,
      baseCredential: recoveryKeyHash,
    });
    return {
      flowId: flow.id,
      accountId: recovery.userCuid,
      registrationResponse,
    };
  },

  recoveryFinish: async (input: RecoveryFinish, crypto: ServerCrypto) => {
    const flow = await opaqueRepository.consumeFlow(input.flowId, "recovery");
    if (!flow.userId || !flow.baseCredential)
      throw new NotFoundException(OPAQUE_ERRORS.INVALID_RECOVERY_KEY);
    await opaqueRepository.commitRecovery(
      flow.userId,
      flow.baseCredential,
      input.vaultVersion,
      credentialOfInput(input),
      protectRecovery(input, crypto),
    );
  },
};
