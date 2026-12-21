import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "@schema/users.schema";

export const opaqueFlows = pgTable(
  "opaque_flows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purpose: varchar("purpose", { length: 16 }).notNull(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    accountId: varchar("account_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 255 }),
    sessionIdHash: varchar("session_id_hash", { length: 64 }),
    baseCredential: text("base_credential"),
    loginState: text("login_state"),
    registrationRecord: text("registration_record"),
    wrappedVaultKey: text("wrapped_vault_key"),
    wrappedVaultKeyIv: varchar("wrapped_vault_key_iv", { length: 32 }),
    verifiedAt: timestamp("verified_at"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("opaque_flows_user_id_idx").on(table.userId),
    index("opaque_flows_expires_at_idx").on(table.expiresAt),
  ],
);
