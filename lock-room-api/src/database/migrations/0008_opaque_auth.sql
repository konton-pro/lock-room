CREATE TABLE "opaque_flows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purpose" varchar(16) NOT NULL,
	"user_id" integer,
	"account_id" varchar(36) NOT NULL,
	"email" varchar(255),
	"session_id_hash" varchar(64),
	"base_credential" text,
	"login_state" text,
	"registration_record" text,
	"wrapped_vault_key" text,
	"wrapped_vault_key_iv" varchar(32),
	"verified_at" timestamp,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "auth_version" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "opaque_record" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "wrapped_vault_key" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "wrapped_vault_key_iv" varchar(32);--> statement-breakpoint
ALTER TABLE "opaque_flows" ADD CONSTRAINT "opaque_flows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "opaque_flows_user_id_idx" ON "opaque_flows" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "opaque_flows_expires_at_idx" ON "opaque_flows" USING btree ("expires_at");