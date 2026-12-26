import { extensionConfig } from "@configs/extension.config";
import { PaymentRequiredException } from "@exceptions/payment-required.exception";
import { EXTENSION_ERRORS } from "@modules/extension/extension.constants";
import { extensionRepository } from "@modules/extension/extension.repository";

export const extensionService = {
  requireAccess: async (accountId: string) => {
    if (!extensionConfig.accessSecret) return;
    if (!(await extensionRepository.hasAccess(accountId)))
      throw new PaymentRequiredException(EXTENSION_ERRORS.NO_ACCESS);
  },
};
