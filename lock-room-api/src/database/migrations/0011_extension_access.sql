CREATE TABLE "extension_access" (
	"account_id" varchar(36) PRIMARY KEY NOT NULL,
	"source" varchar(16) NOT NULL,
	"granted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "extension_access" ADD CONSTRAINT "extension_access_account_id_users_cuid_fk" FOREIGN KEY ("account_id") REFERENCES "public"."users"("cuid") ON DELETE cascade ON UPDATE no action;