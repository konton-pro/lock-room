ALTER TABLE "users" ADD COLUMN "vault_version" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "pending_password_change" uuid;