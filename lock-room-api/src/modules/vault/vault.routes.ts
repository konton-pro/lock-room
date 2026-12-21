import { Elysia } from "elysia";
import { sessionGuard } from "@plugins/auth/session/session.plugin";
import { serverCryptoPlugin } from "@plugins/crypto/server-crypto/server-crypto.plugin";
import { vaultService } from "@modules/vault/vault.service";
import {
  storeVaultSchema,
  updateVaultHeaderSchema,
  updateVaultSchema,
  vaultParamsSchema,
} from "@modules/vault/vault.schema";
import {
  deleteVaultDocs,
  listVaultDocs,
  retrieveVaultDocs,
  storeVaultDocs,
  updateVaultDocs,
  updateVaultHeaderDocs,
} from "@modules/vault/vault.docs";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";

export const vaultRoutes = new Elysia({ prefix: "/vault" })
  .use(sessionGuard)
  .use(serverCryptoPlugin)
  .post(
    "/",
    async ({ body, userId, serverCrypto, set, request }) => {
      const data = storeVaultSchema.body.parse(body);

      const item = await vaultService.store(
        data,
        userId,
        serverCrypto,
        request.headers.get("x-vault-version"),
      );

      set.status = HTTP_STATUS.CREATED;
      return { cuid: item.cuid };
    },
    storeVaultDocs,
  )
  .get(
    "/",
    async ({ userId, serverCrypto }) => {
      return vaultService.list(userId, serverCrypto);
    },
    listVaultDocs,
  )
  .get(
    "/:id",
    async ({ params, userId, serverCrypto }) => {
      const { id } = vaultParamsSchema.params.parse(params);

      return vaultService.retrieve(id, userId, serverCrypto);
    },
    retrieveVaultDocs,
  )
  .patch(
    "/:id",
    async ({ params, body, userId, serverCrypto, set, request }) => {
      const { id } = vaultParamsSchema.params.parse(params);
      const data = updateVaultSchema.body.parse(body);
      await vaultService.update(
        id,
        userId,
        data,
        serverCrypto,
        request.headers.get("x-vault-version"),
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    updateVaultDocs,
  )
  .patch(
    "/:id/header",
    async ({ params, body, userId, serverCrypto, set, request }) => {
      const { id } = vaultParamsSchema.params.parse(params);
      const data = updateVaultHeaderSchema.body.parse(body);
      await vaultService.updateHeader(
        id,
        userId,
        data,
        serverCrypto,
        request.headers.get("x-vault-version"),
      );
      set.status = HTTP_STATUS.NO_CONTENT;
    },
    updateVaultHeaderDocs,
  )
  .delete(
    "/:id",
    async ({ params, userId, set, request }) => {
      const { id } = vaultParamsSchema.params.parse(params);

      await vaultService.remove(
        id,
        userId,
        request.headers.get("x-vault-version"),
      );

      set.status = HTTP_STATUS.NO_CONTENT;
    },
    deleteVaultDocs,
  );
