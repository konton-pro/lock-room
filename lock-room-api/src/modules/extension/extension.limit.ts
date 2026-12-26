import { DefaultContext } from "elysia-rate-limit";
import { TooManyRequestsException } from "@exceptions/too-many-requests.exception";
import {
  EXTENSION_ERRORS,
  MAX_ENTRIES_PER_MINUTE,
} from "@modules/extension/extension.constants";

const attempts = new DefaultContext();
attempts.init({ duration: 60_000 } as Parameters<typeof attempts.init>[0]);

/** Counts per account, so signing in again does not reset it. */
export const limitNewEntries = async (userId: string) => {
  const { count, nextReset } = await attempts.increment(userId);
  if (count > MAX_ENTRIES_PER_MINUTE)
    throw new TooManyRequestsException(
      EXTENSION_ERRORS.TOO_MANY_ENTRIES,
      nextReset,
    );
};
