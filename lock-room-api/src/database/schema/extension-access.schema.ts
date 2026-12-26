import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "@schema/users.schema";

/** Access given by hand stays when a payment is refunded. */
export type AccessSource = "manual" | "payment";

// One row per account that can use the extension. A payment service can write
// here, so it holds nothing else and needs no access to other tables.
export const extensionAccess = pgTable("extension_access", {
  accountId: varchar("account_id", { length: 36 })
    .primaryKey()
    .references(() => users.cuid, { onDelete: "cascade" }),
  source: varchar("source", { length: 16 }).$type<AccessSource>().notNull(),
  grantedAt: timestamp("granted_at").notNull().defaultNow(),
});
