import { Elysia } from "elysia";
import { extensionConfig } from "@configs/extension.config";
import { sessionGuard } from "@plugins/auth/session/session.plugin";
import { openSession } from "@plugins/auth/session/session.resolve";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";
import { serverCryptoPlugin } from "@plugins/crypto/server-crypto/server-crypto.plugin";
import { rateLimitAuthPlugin } from "@plugins/infra/rate-limit/rate-limit-auth.plugin";
import { authRepository } from "@modules/auth/auth.repository";
import {
  extensionGuard,
  extensionOnly,
} from "@modules/extension/extension.guard";
import { extensionRepository } from "@modules/extension/extension.repository";
import { extensionService } from "@modules/extension/extension.service";
import {
  loginFinishSchema,
  loginStartSchema,
} from "@modules/opaque/opaque.schema";
import { opaqueService } from "@modules/opaque/opaque.service";
import { loginCodeSchema } from "@modules/two-factor/two-factor.schema";
import { vaultParamsSchema } from "@modules/vault/vault.schema";
import { vaultService } from "@modules/vault/vault.service";
import { limitNewEntries } from "@modules/extension/extension.limit";
import { createEntrySchema } from "@modules/extension/extension.schema";
import {
  createDocs,
  disconnectDocs,
  listDocs,
  loginCodeDocs,
  loginFinishDocs,
  loginStartDocs,
  logoutDocs,
  retrieveDocs,
  statusDocs,
  ticketDocs,
} from "@modules/extension/extension.docs";

const connect = async <T>(
  request: Request,
  verified: {
    userCuid: string;
    verifiedHash: string;
    codeVerified: boolean;
    response: T;
  },
) => {
  const { response, ...account } = verified;
  const { sessionId: token } = await openSession(request, "extension", account);
  return { ...response, token };
};

const loginRoutes = new Elysia()
  .use(extensionOnly)
  .use(serverCryptoPlugin)
  .use(rateLimitAuthPlugin)
  .post(
    "/login/start",
    ({ body }) => {
      const data = loginStartSchema.parse(body);
      return opaqueService.loginStart(data.email, data.startLoginRequest);
    },
    loginStartDocs,
  )
  .post(
    "/login/finish",
    async ({ body, request, set }) => {
      const data = loginFinishSchema.parse(body);
      const result = await opaqueService.loginFinish(
        data.flowId,
        data.finishLoginRequest,
      );
      set.headers["cache-control"] = "no-store";
      return result.twoFactorRequired ? result : connect(request, result);
    },
    loginFinishDocs,
  )
  .post(
    "/login/two-factor",
    async ({ body, request, serverCrypto, set }) => {
      const data = loginCodeSchema.parse(body);
      const verified = await opaqueService.loginTwoFactor(
        data.flowId,
        data.code,
        serverCrypto,
      );
      set.headers["cache-control"] = "no-store";
      return connect(request, verified);
    },
    loginCodeDocs,
  );

// Reads and adds only: a stolen token cannot change or delete an entry.
const vaultRoutes = new Elysia()
  .use(extensionOnly)
  .use(extensionGuard)
  .use(serverCryptoPlugin)
  .onBeforeHandle(({ userId }) => extensionService.requireAccess(userId))
  .get(
    "/vault",
    ({ userId, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      return vaultService.list(userId, serverCrypto);
    },
    listDocs,
  )
  .get(
    "/vault/:id",
    ({ params, userId, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      const { id } = vaultParamsSchema.params.parse(params);
      return vaultService.retrieve(id, userId, serverCrypto);
    },
    retrieveDocs,
  )
  .post(
    "/vault",
    async ({ body, userId, serverCrypto, request, set }) => {
      await limitNewEntries(userId);
      const data = createEntrySchema.parse(body);
      const { cuid } = await vaultService.store(
        data,
        userId,
        serverCrypto,
        request.headers.get("x-vault-version"),
      );
      set.status = HTTP_STATUS.CREATED;
      return { cuid };
    },
    createDocs,
  );

// Work without access too, so an account can ask for it or leave.
const accountRoutes = new Elysia()
  .use(extensionOnly)
  .use(extensionGuard)
  .post(
    "/access-ticket",
    ({ userId, set }) => {
      set.headers["cache-control"] = "no-store";
      return extensionService.issueTicket(userId);
    },
    ticketDocs,
  )
  .post(
    "/logout",
    async ({ sessionIdHash, set }) => {
      await authRepository.deleteSessionByHash(sessionIdHash);
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    logoutDocs,
  );

export const extensionRoutes = new Elysia({ prefix: "/extension" })
  .use(loginRoutes)
  .use(vaultRoutes)
  .use(accountRoutes);

/** Used by the site to show and end the extension's connection. */
export const extensionConnectionRoutes = new Elysia({
  prefix: "/v2/auth/extension",
})
  .use(sessionGuard)
  .get(
    "/",
    async ({ userId }) => {
      const session = await extensionRepository.findSession(userId);
      return {
        available: extensionConfig.origins.length > 0,
        connected: !!session,
        ...session,
      };
    },
    statusDocs,
  )
  .delete(
    "/",
    async ({ userId, set }) => {
      await extensionRepository.disconnect(userId);
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    disconnectDocs,
  );
