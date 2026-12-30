import fs from "node:fs/promises";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { baselineLegacyMigrations } from "../baseline.js";
import { openTestDatabase } from "./test-db.js";

const { pool: adminPool } = openTestDatabase();
const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../../drizzle");

function splitStatements(sqlText: string): string[] {
  return sqlText
    .split("--> statement-breakpoint")
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

afterAll(async () => {
  await adminPool.end();
});

describe("Drizzle baseline and migration 0001_mcp_tokens_expires_at", () => {
  it("baselines a legacy db:push database, runs Drizzle migrate, preserves tokens, and enforces NOT NULL", async () => {
    const dbName = `env_guard_mig_${Date.now()}`;
    const baseUrl = new URL(
      process.env.DATABASE_URL ??
        "postgresql://envguard:envguard_dev_password@localhost:5432/env_guard"
    );
    await adminPool.query(`CREATE DATABASE "${dbName}"`);
    baseUrl.pathname = `/${dbName}`;
    const migPool = new pg.Pool({ connectionString: baseUrl.toString() });

    try {
      const sql0 = await fs.readFile(path.join(MIGRATIONS_DIR, "0000_initial_schema.sql"), "utf8");
      for (const stmt of splitStatements(sql0)) {
        await migPool.query(stmt);
      }

      const userRes = await migPool.query<{ id: string }>(
        `INSERT INTO "users" ("name","email","password_hash","global_role") VALUES ('Admin','mig@x.io','h','ADMIN') RETURNING "id"`
      );
      const userId = userRes.rows[0]!.id;
      const projRes = await migPool.query<{ id: string }>(
        `INSERT INTO "projects" ("name","slug","owner_id") VALUES ('Core','core',$1) RETURNING "id"`,
        [userId]
      );
      const projectId = projRes.rows[0]!.id;

      await migPool.query(
        `INSERT INTO "mcp_tokens" ("user_id","project_id","name","token_prefix","token_hash","allowed_environments","scopes")
         VALUES ($1,$2,'Legacy Agent','eg_live_legacy','legacyhash123','["development"]'::jsonb,'["read"]'::jsonb)`,
        [userId, projectId]
      );

      const firstBaseline = await baselineLegacyMigrations(migPool, MIGRATIONS_DIR);
      expect(firstBaseline).toEqual({ baselined: true, reason: "baselined_initial_schema" });
      const secondBaseline = await baselineLegacyMigrations(migPool, MIGRATIONS_DIR);
      expect(secondBaseline).toEqual({ baselined: false, reason: "already_tracked" });

      await migrate(drizzle(migPool), { migrationsFolder: MIGRATIONS_DIR });

      const tokens = await migPool.query<{
        name: string;
        expires_at: Date;
        revoked_at: Date | null;
      }>(`SELECT "name","expires_at","revoked_at" FROM "mcp_tokens"`);
      expect(tokens.rows).toHaveLength(1);
      expect(tokens.rows[0]?.name).toBe("Legacy Agent");
      expect(tokens.rows[0]?.revoked_at).toBeNull();
      const remainingDays =
        (tokens.rows[0]!.expires_at.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
      expect(remainingDays).toBeGreaterThan(29);
      expect(remainingDays).toBeLessThanOrEqual(30.1);

      await expect(
        migPool.query(
          `INSERT INTO "mcp_tokens" ("user_id","project_id","name","token_prefix","token_hash","allowed_environments","scopes","expires_at")
           VALUES ($1,$2,'Null Exp','eg_live_null00','nullhash456','["development"]'::jsonb,'["read"]'::jsonb,NULL)`,
          [userId, projectId]
        )
      ).rejects.toThrow(/null value in column "expires_at"/i);
    } finally {
      await migPool.end();
      await adminPool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
    }
  });
});
