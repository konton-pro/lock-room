import {
  customType,
  integer,
  pgTable,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "@schema/users.schema";

const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const twoFactor = pgTable("two_factor", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  secret: bytea("secret").notNull(),
  secretIv: bytea("secret_iv").notNull(),
  secretTag: bytea("secret_tag").notNull(),
  // Null until the user proves the authenticator app works.
  enabledAt: timestamp("enabled_at"),
  // Last accepted 30-second step, so a code never works twice.
  lastUsedStep: integer("last_used_step").notNull().default(0),
  backupCodeHashes: varchar("backup_code_hashes", { length: 64 })
    .array()
    .notNull()
    .default([]),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  // Locks since the last accepted code. Each one lasts longer.
  lockCount: integer("lock_count").notNull().default(0),
  lockedUntil: timestamp("locked_until"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
