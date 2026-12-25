import { createHmac, hkdfSync, randomBytes } from "node:crypto";
import { cryptoConfig } from "@configs/crypto.config";
import { ConflictException } from "@exceptions/conflict.exception";
import { ForbiddenException } from "@exceptions/forbidden.exception";
import { TooManyRequestsException } from "@exceptions/too-many-requests.exception";
import { UnauthorizedException } from "@exceptions/unauthorized.exception";
import {
  generateTotpSecret,
  matchTotp,
  toBase32,
  totpUri,
} from "@plugins/crypto/totp/totp.helpers";
import { authRepository } from "@modules/auth/auth.repository";
import { OPAQUE_ERRORS } from "@modules/opaque/opaque.constants";
import { extensionRepository } from "@modules/extension/extension.repository";
import { opaqueRepository } from "@modules/opaque/opaque.repository";
import { twoFactorRepository } from "@modules/two-factor/two-factor.repository";
import {
  BACKUP_CODE_COUNT,
  BACKUP_CODE_LENGTH,
  TWO_FACTOR_ERRORS,
} from "@modules/two-factor/two-factor.constants";
import type { ServerCrypto } from "@modules/vault/vault.types";
import type { TwoFactor } from "@modules/two-factor/two-factor.types";

const requireUser = async (cuid: string) => {
  const user = await authRepository.findByCuid(cuid);
  if (!user) throw new UnauthorizedException("Invalid session");
  return user;
};

// Keyed with the server secret, so a leaked database cannot be searched offline.
const hashBackupCode = (userId: number, code: string) => {
  const key = hkdfSync(
    "sha256",
    cryptoConfig.masterKey,
    "",
    "lock-room/v2/backup-code",
    32,
  );
  return createHmac("sha256", Buffer.from(key))
    .update(`${userId}:${code}`)
    .digest("hex");
};

const createBackupCodes = (userId: number) => {
  const codes = Array.from({ length: BACKUP_CODE_COUNT }, () =>
    toBase32(randomBytes(8)).slice(0, BACKUP_CODE_LENGTH),
  );
  return {
    backupCodes: codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`),
    hashes: codes.map((code) => hashBackupCode(userId, code)),
  };
};

const decryptSecret = (row: TwoFactor, crypto: ServerCrypto) =>
  crypto.decrypt(row.secret, row.secretIv, row.secretTag);

const acceptCode = (row: TwoFactor, code: string, crypto: ServerCrypto) => {
  if (code.length !== BACKUP_CODE_LENGTH) {
    const step = matchTotp(decryptSecret(row, crypto), code, row.lastUsedStep);
    return step === null ? null : { lastUsedStep: step };
  }
  const hash = hashBackupCode(row.userId, code);
  return row.backupCodeHashes.includes(hash)
    ? { backupCodeHashes: row.backupCodeHashes.filter((h) => h !== hash) }
    : null;
};

export const twoFactorService = {
  isEnabled: async (userId: number) =>
    !!(await twoFactorRepository.find(userId))?.enabledAt,

  /**
   * Accepts an authenticator or backup code once, or throws. Returns how many
   * wrong codes were entered since the last accepted one.
   */
  verify: async (userId: number, code: string, crypto: ServerCrypto) => {
    const result = await twoFactorRepository.verify(userId, (row) =>
      acceptCode(row, code, crypto),
    );
    if (result.status === "disabled")
      throw new ConflictException(TWO_FACTOR_ERRORS.NOT_ENABLED);
    if (result.status === "locked")
      throw new TooManyRequestsException(
        TWO_FACTOR_ERRORS.LOCKED,
        result.lockedUntil,
      );
    if (result.status === "invalid")
      throw new ForbiddenException(TWO_FACTOR_ERRORS.INVALID_CODE);
    return result.failedCodes;
  },

  status: async (cuid: string) => {
    const user = await requireUser(cuid);
    const row = await twoFactorRepository.find(user.id);
    return row?.enabledAt
      ? { enabled: true, backupCodesLeft: row.backupCodeHashes.length }
      : { enabled: false, backupCodesLeft: 0 };
  },

  setup: async (
    scope: { cuid: string; sessionIdHash: string },
    reauthId: string,
    crypto: ServerCrypto,
  ) => {
    const user = await requireUser(scope.cuid);
    if (user.authVersion !== 2)
      throw new ConflictException(OPAQUE_ERRORS.NOT_UPGRADED);
    const reauth = await opaqueRepository.findVerifiedReauth(reauthId, {
      userId: user.id,
      sessionIdHash: scope.sessionIdHash,
    });
    await opaqueRepository.deleteFlow(reauth.id);
    const secret = generateTotpSecret();
    const { encrypted, iv, tag } = crypto.encrypt(secret);
    const saved = await twoFactorRepository.savePending(user.id, {
      secret: encrypted,
      secretIv: iv,
      secretTag: tag,
    });
    if (!saved) throw new ConflictException(TWO_FACTOR_ERRORS.ALREADY_ENABLED);
    return { secret: toBase32(secret), uri: totpUri(secret, user.email) };
  },

  enable: async (cuid: string, code: string, crypto: ServerCrypto) => {
    const user = await requireUser(cuid);
    const pending = await twoFactorRepository.find(user.id);
    if (!pending) throw new ConflictException(TWO_FACTOR_ERRORS.SETUP_REQUIRED);
    if (pending.enabledAt)
      throw new ConflictException(TWO_FACTOR_ERRORS.ALREADY_ENABLED);
    const step = matchTotp(decryptSecret(pending, crypto), code);
    if (step === null)
      throw new ForbiddenException(TWO_FACTOR_ERRORS.INVALID_CODE);
    const { backupCodes, hashes } = createBackupCodes(user.id);
    if (!(await twoFactorRepository.enable(pending, step, hashes)))
      throw new ConflictException(TWO_FACTOR_ERRORS.SETUP_REQUIRED);
    // It signed in without a code, so it has to sign in again.
    await extensionRepository.disconnect(cuid);
    return { backupCodes };
  },

  replaceBackupCodes: async (
    cuid: string,
    code: string,
    crypto: ServerCrypto,
  ) => {
    const user = await requireUser(cuid);
    await twoFactorService.verify(user.id, code, crypto);
    const { backupCodes, hashes } = createBackupCodes(user.id);
    await twoFactorRepository.replaceBackupCodes(user.id, hashes);
    return { backupCodes };
  },

  disable: async (cuid: string, code: string, crypto: ServerCrypto) => {
    const user = await requireUser(cuid);
    await twoFactorService.verify(user.id, code, crypto);
    await twoFactorRepository.remove(user.id);
  },
};
