import { extensionConfig } from "@configs/extension.config";
import { NotFoundException } from "@exceptions/not-found.exception";
import { PaymentRequiredException } from "@exceptions/payment-required.exception";
import { EXTENSION_ERRORS } from "@modules/extension/extension.constants";
import { extensionRepository } from "@modules/extension/extension.repository";
import { createAccessTicket } from "@modules/extension/extension.ticket";

export const extensionService = {
  requireAccess: async (accountId: string) => {
    if (!extensionConfig.accessSecret) return;
    if (!(await extensionRepository.hasAccess(accountId)))
      throw new PaymentRequiredException(EXTENSION_ERRORS.NO_ACCESS);
  },

  issueTicket: (accountId: string) => {
    if (!extensionConfig.accessSecret)
      throw new NotFoundException(EXTENSION_ERRORS.ACCESS_IS_OPEN);
    return { ticket: createAccessTicket(accountId) };
  },
};
