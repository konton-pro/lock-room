import { drizzle } from "drizzle-orm/node-postgres";
import { pool } from "@database/connection";
import * as usersSchema from "@schema/users.schema";
import * as vaultSchema from "@schema/vault.schema";
import * as recoveryKeysSchema from "@schema/recovery-keys.schema";
import * as userSessionsSchema from "@schema/user-sessions.schema";
import * as extensionAccessSchema from "@schema/extension-access.schema";
import * as opaqueFlowsSchema from "@schema/opaque-flows.schema";

export const db = drizzle(pool, {
  schema: {
    ...usersSchema,
    ...vaultSchema,
    ...recoveryKeysSchema,
    ...userSessionsSchema,
    ...extensionAccessSchema,
    ...opaqueFlowsSchema,
  },
});
