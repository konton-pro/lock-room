import { BadRequestException } from "@exceptions/bad-request.exception";
import { ForbiddenException } from "@exceptions/forbidden.exception";
import { NotFoundException } from "@exceptions/not-found.exception";
import { vaultRepository } from "@modules/vault/vault.repository";
import { VAULT_ERRORS } from "@modules/vault/vault.constants";
import type {
  ServerCrypto,
  StoreVaultInput,
  UpdateVaultInput,
} from "@modules/vault/vault.types";

import type { vault } from "@schema/vault.schema";

export function decryptVaultItem(
  row: typeof vault.$inferSelect,
  crypto: ServerCrypto,
) {
  try {
    return {
      cuid: row.cuid,
      encryptedHeader: crypto
        .decrypt(row.encryptedHeader, row.serverHeaderIv, row.serverHeaderTag)
        .toString("base64"),
      encryptedBody: crypto
        .decrypt(row.encryptedBody, row.serverBodyIv, row.serverBodyTag)
        .toString("base64"),
      clientIv: row.clientIv.toString("base64"),
      clientHeaderIv: row.clientHeaderIv?.toString("base64"),
      createdAt: row.createdAt,
    };
  } catch {
    throw new BadRequestException(VAULT_ERRORS.DECRYPTION_FAILED);
  }
}

export function encryptVaultItem(
  input: UpdateVaultInput,
  crypto: ServerCrypto,
) {
  const header = crypto.encrypt(Buffer.from(input.encryptedHeader, "base64"));
  const body = crypto.encrypt(Buffer.from(input.encryptedBody, "base64"));
  return {
    encryptedHeader: header.encrypted,
    encryptedBody: body.encrypted,
    clientIv: Buffer.from(input.clientIv, "base64"),
    clientHeaderIv: Buffer.from(input.clientHeaderIv, "base64"),
    serverHeaderIv: header.iv,
    serverHeaderTag: header.tag,
    serverBodyIv: body.iv,
    serverBodyTag: body.tag,
  };
}

export const vaultService = {
  store: async (
    input: StoreVaultInput,
    userId: string,
    crypto: ServerCrypto,
    version: string | null,
  ) => {
    const headerL2 = crypto.encrypt(
      Buffer.from(input.encryptedHeader, "base64"),
    );
    const bodyL2 = crypto.encrypt(Buffer.from(input.encryptedBody, "base64"));

    const item = await vaultRepository.create(
      {
        userCuid: userId,
        encryptedHeader: headerL2.encrypted,
        encryptedBody: bodyL2.encrypted,
        clientIv: Buffer.from(input.clientIv, "base64"),
        clientHeaderIv: input.clientHeaderIv
          ? Buffer.from(input.clientHeaderIv, "base64")
          : undefined,
        serverHeaderIv: headerL2.iv,
        serverHeaderTag: headerL2.tag,
        serverBodyIv: bodyL2.iv,
        serverBodyTag: bodyL2.tag,
      },
      version,
    );

    if (!item) throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);
    return item;
  },

  retrieve: async (cuid: string, userId: string, crypto: ServerCrypto) => {
    const row = await vaultRepository.findByCuid(cuid);

    if (!row) throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);

    if (row.user?.cuid !== userId)
      throw new ForbiddenException(VAULT_ERRORS.FORBIDDEN);

    return decryptVaultItem(row, crypto);
  },

  list: async (userId: string, crypto: ServerCrypto) => {
    const rows = await vaultRepository.findAllByUserCuid(userId);

    return rows.map((row) => {
      let headerDecrypted: Buffer;

      try {
        headerDecrypted = crypto.decrypt(
          row.encryptedHeader,
          row.serverHeaderIv,
          row.serverHeaderTag,
        );
      } catch {
        throw new BadRequestException(VAULT_ERRORS.DECRYPTION_FAILED);
      }

      return {
        cuid: row.cuid,
        encryptedHeader: headerDecrypted.toString("base64"),
        clientIv: row.clientIv.toString("base64"),
        clientHeaderIv: row.clientHeaderIv?.toString("base64"),
        createdAt: row.createdAt,
      };
    });
  },

  update: async (
    cuid: string,
    userId: string,
    input: UpdateVaultInput,
    crypto: ServerCrypto,
    version: string | null,
  ) => {
    const updated = await vaultRepository.update(
      cuid,
      userId,
      encryptVaultItem(input, crypto),
      version,
    );
    if (!updated) throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);
  },

  updateHeader: async (
    cuid: string,
    userId: string,
    input: {
      encryptedHeader: string;
      clientHeaderIv: string;
      expectedHeaderIv?: string;
    },
    crypto: ServerCrypto,
    version: string | null,
  ) => {
    const header = crypto.encrypt(Buffer.from(input.encryptedHeader, "base64"));
    const updated = await vaultRepository.update(
      cuid,
      userId,
      {
        encryptedHeader: header.encrypted,
        clientHeaderIv: Buffer.from(input.clientHeaderIv, "base64"),
        serverHeaderIv: header.iv,
        serverHeaderTag: header.tag,
      },
      version,
      input.expectedHeaderIv
        ? Buffer.from(input.expectedHeaderIv, "base64")
        : undefined,
    );
    if (!updated) throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);
  },

  remove: async (cuid: string, userId: string, version: string | null) => {
    const row = await vaultRepository.findByCuid(cuid);
    if (!row) throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);

    if (row.user?.cuid !== userId)
      throw new NotFoundException(VAULT_ERRORS.NOT_FOUND);

    await vaultRepository.removeByCuid(cuid, userId, version);
  },
};
