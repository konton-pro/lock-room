import { createId } from "@paralleldrive/cuid2";
import {
  index,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { vault } from "@schema/vault.schema";
import { recoveryKeys } from "@schema/recovery-keys.schema";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    cuid: varchar("cuid", { length: 36 })
      .notNull()
      .unique()
      .$defaultFn(() => createId()),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: varchar("password", { length: 255 }),
    authVersion: smallint("auth_version").notNull().default(1),
    opaqueRecord: text("opaque_record"),
    wrappedVaultKey: text("wrapped_vault_key"),
    wrappedVaultKeyIv: varchar("wrapped_vault_key_iv", { length: 32 }),
    encryptedMasterKey: text("encrypted_master_key"),
    masterKeyIv: varchar("master_key_iv", { length: 64 }),
    masterKeyTag: varchar("master_key_tag", { length: 64 }),
    masterKeySalt: varchar("master_key_salt", { length: 64 }),
    vaultVersion: uuid("vault_version"),
    pendingPasswordChange: uuid("pending_password_change"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("users_email_idx").on(table.email)],
);

export const usersRelations = relations(users, ({ many, one }) => ({
  vault: many(vault),
  recoveryKey: one(recoveryKeys),
}));
