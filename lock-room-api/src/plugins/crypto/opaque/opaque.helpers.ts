import * as opaque from "@serenity-kit/opaque";
import { opaqueConfig } from "@configs/opaque.config";
import { serverConfig } from "@configs/server.config";
import { BadRequestException } from "@exceptions/bad-request.exception";

await opaque.ready;

if (serverConfig.isProduction && !opaqueConfig.serverSetup)
  throw new Error("OPAQUE_SERVER_SETUP is required in production");

const MALFORMED_MESSAGE = "Malformed OPAQUE message";

const serverSetup = () => {
  if (!opaqueConfig.serverSetup)
    throw new Error("OPAQUE_SERVER_SETUP is not configured");
  return opaqueConfig.serverSetup;
};

const parse = <T>(run: () => T): T => {
  try {
    return run();
  } catch {
    throw new BadRequestException(MALFORMED_MESSAGE);
  }
};

export const opaqueServer = {
  registrationResponse: (userIdentifier: string, registrationRequest: string) =>
    parse(
      () =>
        opaque.server.createRegistrationResponse({
          serverSetup: serverSetup(),
          userIdentifier,
          registrationRequest,
        }).registrationResponse,
    ),

  startLogin: (
    userIdentifier: string,
    registrationRecord: string | null,
    startLoginRequest: string,
  ) =>
    parse(() =>
      opaque.server.startLogin({
        serverSetup: serverSetup(),
        userIdentifier,
        registrationRecord,
        startLoginRequest,
      }),
    ),

  finishLogin: (serverLoginState: string, finishLoginRequest: string) => {
    try {
      opaque.server.finishLogin({ serverLoginState, finishLoginRequest });
      return true;
    } catch {
      return false;
    }
  },
};
