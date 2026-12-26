import { HttpError } from "@plugins/core/error-handler/http-error";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";

export class PaymentRequiredException extends HttpError {
  constructor(message = "Payment required") {
    super(HTTP_STATUS.PAYMENT_REQUIRED, message);
  }
}
