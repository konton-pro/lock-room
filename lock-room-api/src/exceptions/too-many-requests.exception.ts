import { HttpError } from "@plugins/core/error-handler/http-error";
import { HTTP_STATUS } from "@plugins/core/error-handler/http-status.constants";

export class TooManyRequestsException extends HttpError {
  constructor(
    message: string,
    private readonly retryAt: Date,
  ) {
    super(HTTP_STATUS.TOO_MANY_REQUESTS, message);
  }

  // Tells an account lock apart from the per-minute rate limit.
  override toResponse() {
    const seconds = Math.ceil((this.retryAt.getTime() - Date.now()) / 1000);
    return { ...super.toResponse(), retryAfterSeconds: Math.max(1, seconds) };
  }
}
