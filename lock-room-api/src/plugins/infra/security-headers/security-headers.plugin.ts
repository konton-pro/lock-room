import { Elysia } from "elysia";
import {
  API_SECURITY_HEADERS,
  DOCS_PATH_PREFIX,
} from "@plugins/infra/security-headers/security-headers.constants";

export const securityHeadersPlugin = new Elysia({
  name: "plugin:security-headers",
}).onRequest(({ request, set }) => {
  if (new URL(request.url).pathname.startsWith(DOCS_PATH_PREFIX)) return;
  Object.assign(set.headers, API_SECURITY_HEADERS);
});
