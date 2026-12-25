import { Elysia } from "elysia";
import { sessionGuard } from "@plugins/auth/session/session.plugin";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";
import { serverCryptoPlugin } from "@plugins/crypto/server-crypto/server-crypto.plugin";
import { rateLimitAuthPlugin } from "@plugins/infra/rate-limit/rate-limit-auth.plugin";
import { twoFactorService } from "@modules/two-factor/two-factor.service";
import {
  codeSchema,
  enableSchema,
  setupSchema,
} from "@modules/two-factor/two-factor.schema";
import {
  backupCodesDocs,
  disableDocs,
  enableDocs,
  setupDocs,
  statusDocs,
} from "@modules/two-factor/two-factor.docs";

export const twoFactorRoutes = new Elysia({ prefix: "/v2/auth/two-factor" })
  .use(serverCryptoPlugin)
  .use(rateLimitAuthPlugin)
  .use(sessionGuard)
  .get("/", ({ userId }) => twoFactorService.status(userId), statusDocs)
  .post(
    "/setup",
    ({ body, userId, sessionIdHash, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      return twoFactorService.setup(
        { cuid: userId, sessionIdHash },
        setupSchema.parse(body).reauthId,
        serverCrypto,
      );
    },
    setupDocs,
  )
  .post(
    "/enable",
    ({ body, userId, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      return twoFactorService.enable(
        userId,
        enableSchema.parse(body).code,
        serverCrypto,
      );
    },
    enableDocs,
  )
  .post(
    "/backup-codes",
    ({ body, userId, serverCrypto, set }) => {
      set.headers["cache-control"] = "no-store";
      return twoFactorService.replaceBackupCodes(
        userId,
        codeSchema.parse(body).code,
        serverCrypto,
      );
    },
    backupCodesDocs,
  )
  .post(
    "/disable",
    async ({ body, userId, serverCrypto, set }) => {
      await twoFactorService.disable(
        userId,
        codeSchema.parse(body).code,
        serverCrypto,
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    disableDocs,
  );
