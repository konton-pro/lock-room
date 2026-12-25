import { Elysia } from "elysia";
import { sessionGuard } from "@plugins/auth/session/session.plugin";
import {
  buildClearSessionCookie,
  buildSessionCookie,
} from "@plugins/auth/session/session.cookie";
import {
  generateSessionId,
  hashSessionId,
  hashUserAgent,
} from "@plugins/auth/session/session.hash";
import { resolveSubnet } from "@plugins/auth/session/session.network";
import { getSessionExpiresAt } from "@plugins/auth/session/session.time";
import { serverCryptoPlugin } from "@plugins/crypto/server-crypto/server-crypto.plugin";
import { rateLimitAuthPlugin } from "@plugins/infra/rate-limit/rate-limit-auth.plugin";
import { authService } from "@modules/auth/auth.service";
import { authRepository } from "@modules/auth/auth.repository";
import { loginSchema, registerSchema } from "@modules/auth/auth.schema";
import { loginDocs, logoutDocs, registerDocs } from "@modules/auth/auth.docs";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";

import {
  changePassword,
  passwordChangeStatus,
  preparePasswordChange,
} from "./password-change.schema";
import { passwordChangeService } from "./password-change.service";

export const authRoutes = new Elysia({ prefix: "/auth" })
  .use(serverCryptoPlugin)
  .use(rateLimitAuthPlugin)
  .post(
    "/register",
    async ({ body, serverCrypto, set }) => {
      const data = registerSchema.body.parse(body);
      const user = await authService.register(
        data.name,
        data.email,
        data.password,
        {
          encryptedMasterKey: data.encryptedMasterKey,
          masterKeyIv: data.masterKeyIv,
          masterKeyTag: data.masterKeyTag,
          masterKeySalt: data.masterKeySalt,
        },
        {
          encryptedPayload: data.recoveryEncryptedPayload,
          iv: data.recoveryIv,
          tag: data.recoveryTag,
          recoveryKeyHash: data.recoveryKeyHash,
        },
        serverCrypto,
      );
      set.status = 201;
      return { id: user.cuid, email: user.email };
    },
    registerDocs,
  )
  .post(
    "/login",
    async ({ body, request, set }) => {
      const data = loginSchema.body.parse(body);
      const { userCuid, name, masterKeyData, vaultVersion, verifiedHash } =
        await authService.login(data.email, data.password);

      const sessionId = generateSessionId();
      const sessionIdHash = hashSessionId(sessionId);
      const expiresAt = getSessionExpiresAt();
      const requestIpSubnet = resolveSubnet(request);
      const requestUserAgentHash = hashUserAgent(
        request.headers.get("user-agent"),
      );

      await authRepository.createSession({
        client: "web",
        userCuid,
        verifiedHash,
        codeVerified: false,
        sessionIdHash,
        ipSubnet: requestIpSubnet,
        userAgentHash: requestUserAgentHash,
        expiresAt,
      });

      set.headers["set-cookie"] = buildSessionCookie(sessionId, expiresAt);

      return { name, ...masterKeyData, vaultVersion };
    },
    loginDocs,
  )
  .use(sessionGuard)
  .post(
    "/change-password/prepare",
    async ({ body, userId, sessionIdHash, serverCrypto, set }) => {
      const data = preparePasswordChange.parse(body);
      set.headers["cache-control"] = "no-store";
      return passwordChangeService.prepare(
        userId,
        sessionIdHash,
        data.currentPassword,
        serverCrypto,
      );
    },
    {
      detail: {
        tags: ["Auth"],
        summary: "Verify credentials and fetch the encrypted vault snapshot",
      },
    },
  )
  .post(
    "/change-password",
    async ({ body, userId, sessionIdHash, serverCrypto, set }) => {
      await passwordChangeService.commit(
        userId,
        sessionIdHash,
        changePassword.parse(body),
        serverCrypto,
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    {
      detail: {
        tags: ["Auth"],
        summary: "Atomically replace credentials and all encrypted entries",
      },
    },
  )
  .post(
    "/change-password/status",
    async ({ body, userId, sessionIdHash }) => {
      const data = passwordChangeStatus.parse(body);
      return passwordChangeService.resolve(
        userId,
        sessionIdHash,
        data.changeId,
        data.previousVersion,
      );
    },
    {
      detail: {
        tags: ["Auth"],
        summary: "Confirm a password change or cancel it if still pending",
      },
    },
  )
  .post(
    "/logout",
    async ({ sessionIdHash, set }) => {
      await authRepository.deleteSessionByHash(sessionIdHash);
      set.headers["set-cookie"] = buildClearSessionCookie();
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    logoutDocs,
  );
