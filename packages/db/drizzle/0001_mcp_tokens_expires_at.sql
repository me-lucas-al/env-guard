ALTER TABLE "mcp_tokens" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;
--> statement-breakpoint
UPDATE "mcp_tokens" SET "expires_at" = now() + interval '30 days' WHERE "expires_at" IS NULL;
--> statement-breakpoint
ALTER TABLE "mcp_tokens" ALTER COLUMN "expires_at" SET NOT NULL;
