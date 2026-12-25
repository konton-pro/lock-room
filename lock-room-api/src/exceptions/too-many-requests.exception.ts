import { HttpError } from "@plugins/core/error-handler/http-error";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";

export class TooManyRequestsException extends HttpError {
  constructor(message: string) {
    super(HTTP_STATUS.TOO_MANY_REQUESTS, message);
  }
}
