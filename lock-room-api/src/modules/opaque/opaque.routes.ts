import { Elysia } from "elysia";
import { sessionGuard } from "@plugins/auth/session/session.plugin";
import { buildSessionCookie } from "@plugins/auth/session/session.cookie";
import {
  generateSessionId,
  hashSessionId,
  hashUserAgent,
} from "@plugins/auth/session/session.hash";
import { resolveSubnet } from "@plugins/auth/session/session.network";
import { getSessionExpiresAt } from "@plugins/auth/session/session.time";
import { serverCryptoPlugin } from "@plugins/crypto/server-crypto/server-crypto.plugin";
import { rateLimitAuthPlugin } from "@plugins/infra/rate-limit/rate-limit-auth.plugin";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";
import { authRepository } from "@modules/auth/auth.repository";
import { opaqueService } from "@modules/opaque/opaque.service";
import { loginCodeSchema } from "@modules/two-factor/two-factor.schema";
import { loginCodeDocs } from "@modules/two-factor/two-factor.docs";
import {
  changePasswordPrepareSchema,
  changePasswordSchema,
  loginFinishSchema,
  loginStartSchema,
  reauthFinishSchema,
  reauthStartSchema,
  recoveryFinishSchema,
  recoveryStartSchema,
  registerFinishSchema,
  registerStartSchema,
  upgradeStartSchema,
  upgradeVerifySchema,
} from "@modules/opaque/opaque.schema";
import {
  changePasswordDocs,
  changePasswordPrepareDocs,
  loginFinishDocs,
  loginStartDocs,
  reauthFinishDocs,
  reauthStartDocs,
  recoveryFinishDocs,
  recoveryStartDocs,
  registerFinishDocs,
  registerStartDocs,
  upgradeCommitDocs,
  upgradeStartDocs,
  upgradeStatusDocs,
  upgradeVerifyDocs,
} from "@modules/opaque/opaque.docs";

const openSession = async (
  request: Request,
  account: { userCuid: string; verifiedHash: string },
) => {
  const sessionId = generateSessionId();
  const expiresAt = getSessionExpiresAt();
  await authRepository.createSession({
    ...account,
    sessionIdHash: hashSessionId(sessionId),
    ipSubnet: resolveSubnet(request),
    userAgentHash: hashUserAgent(request.headers.get("user-agent")),
    expiresAt,
  });
  return buildSessionCookie(sessionId, expiresAt);
};

const publicRoutes = new Elysia()
  .use(serverCryptoPlugin)
  .use(rateLimitAuthPlugin)
  .post(
    "/auth/register/start",
    ({ body }) => {
      const data = registerStartSchema.parse(body);
      return opaqueService.registerStart(data.email, data.registrationRequest);
    },
    registerStartDocs,
  )
  .post(
    "/auth/register/finish",
    async ({ body, serverCrypto, set }) => {
      const data = registerFinishSchema.parse(body);
      const user = await opaqueService.registerFinish(data, serverCrypto);
      set.status = HTTP_STATUS.CREATED;
      return user;
    },
    registerFinishDocs,
  )
  .post(
    "/auth/login/start",
    ({ body }) => {
      const data = loginStartSchema.parse(body);
      return opaqueService.loginStart(data.email, data.startLoginRequest);
    },
    loginStartDocs,
  )
  .post(
    "/auth/login/finish",
    async ({ body, request, set }) => {
      const data = loginFinishSchema.parse(body);
      const result = await opaqueService.loginFinish(
        data.flowId,
        data.finishLoginRequest,
      );
      set.headers["cache-control"] = "no-store";
      if (result.twoFactorRequired) return result;

      const { userCuid, verifiedHash, response } = result;
      set.headers["set-cookie"] = await openSession(request, {
        userCuid,
        verifiedHash,
      });
      return response;
    },
    loginFinishDocs,
  )
  .post(
    "/auth/login/two-factor",
    async ({ body, request, serverCrypto, set }) => {
      const data = loginCodeSchema.parse(body);
      const { userCuid, verifiedHash, response } =
        await opaqueService.loginTwoFactor(
          data.flowId,
          data.code,
          serverCrypto,
        );
      set.headers["cache-control"] = "no-store";
      set.headers["set-cookie"] = await openSession(request, {
        userCuid,
        verifiedHash,
      });
      return response;
    },
    loginCodeDocs,
  )
  .post(
    "/recovery/reset/start",
    ({ body }) => {
      const data = recoveryStartSchema.parse(body);
      return opaqueService.recoveryStart(
        data.email,
        data.recoveryKeyHash,
        data.registrationRequest,
      );
    },
    recoveryStartDocs,
  )
  .post(
    "/recovery/reset/finish",
    async ({ body, serverCrypto, set }) => {
      await opaqueService.recoveryFinish(
        recoveryFinishSchema.parse(body),
        serverCrypto,
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    recoveryFinishDocs,
  );

const sessionRoutes = new Elysia()
  .use(serverCryptoPlugin)
  .use(rateLimitAuthPlugin)
  .use(sessionGuard)
  .post(
    "/auth/upgrade/start",
    ({ body, userId, sessionIdHash }) =>
      opaqueService.upgradeStart(
        { cuid: userId, sessionIdHash },
        upgradeStartSchema.parse(body).registrationRequest,
      ),
    upgradeStartDocs,
  )
  .post(
    "/auth/upgrade/verify",
    ({ body, userId, sessionIdHash }) =>
      opaqueService.upgradeVerify(
        { cuid: userId, sessionIdHash },
        upgradeVerifySchema.parse(body),
      ),
    upgradeVerifyDocs,
  )
  .post(
    "/auth/upgrade/commit",
    async ({ body, userId, sessionIdHash, set }) => {
      const data = loginFinishSchema.parse(body);
      await opaqueService.upgradeCommit(
        { cuid: userId, sessionIdHash },
        data.flowId,
        data.finishLoginRequest,
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    upgradeCommitDocs,
  )
  .post(
    "/auth/upgrade/status",
    ({ userId, sessionIdHash }) =>
      opaqueService.upgradeStatus({ cuid: userId, sessionIdHash }),
    upgradeStatusDocs,
  )
  .post(
    "/auth/reauth/start",
    ({ body, userId, sessionIdHash }) =>
      opaqueService.reauthStart(
        { cuid: userId, sessionIdHash },
        reauthStartSchema.parse(body).startLoginRequest,
      ),
    reauthStartDocs,
  )
  .post(
    "/auth/reauth/finish",
    ({ body, userId, sessionIdHash }) =>
      opaqueService.reauthFinish(
        { cuid: userId, sessionIdHash },
        reauthFinishSchema.parse(body),
      ),
    reauthFinishDocs,
  )
  .post(
    "/auth/change-password/prepare",
    ({ body, userId, sessionIdHash, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      return opaqueService.changePasswordPrepare(
        { cuid: userId, sessionIdHash },
        changePasswordPrepareSchema.parse(body).reauthId,
        serverCrypto,
      );
    },
    changePasswordPrepareDocs,
  )
  .post(
    "/auth/change-password",
    async ({ body, userId, sessionIdHash, serverCrypto, set }) => {
      await opaqueService.changePassword(
        { cuid: userId, sessionIdHash },
        changePasswordSchema.parse(body),
        serverCrypto,
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    changePasswordDocs,
  );

export const opaqueRoutes = new Elysia({ prefix: "/v2" })
  .use(publicRoutes)
  .use(sessionRoutes);
