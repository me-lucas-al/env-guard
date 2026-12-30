import { readMigrationFiles } from "drizzle-orm/migrator";
import type pg from "pg";

export interface BaselineResult {
  baselined: boolean;
  reason: "fresh_database" | "already_tracked" | "baselined_initial_schema";
}

export async function baselineLegacyMigrations(
  pool: pg.Pool,
  migrationsFolder: string
): Promise<BaselineResult> {
  const migrations = readMigrationFiles({ migrationsFolder });
  const initial = migrations[0];
  if (!initial) {
    throw new Error("No initial Drizzle migration found");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existsRes = await client.query<{ users_oid: string | null; tokens_oid: string | null }>(
      `SELECT to_regclass('public.users') AS users_oid, to_regclass('public.mcp_tokens') AS tokens_oid`
    );
    const hasLegacySchema = Boolean(existsRes.rows[0]?.users_oid && existsRes.rows[0]?.tokens_oid);
    if (!hasLegacySchema) {
      await client.query("COMMIT");
      return { baselined: false, reason: "fresh_database" };
    }

    await client.query(`CREATE SCHEMA IF NOT EXISTS "drizzle"`);
    await client.query(
      `CREATE TABLE IF NOT EXISTS "drizzle"."__drizzle_migrations" (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )`
    );

    const trackedRes = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM "drizzle"."__drizzle_migrations"`
    );
    if ((trackedRes.rows[0]?.count ?? 0) > 0) {
      await client.query("COMMIT");
      return { baselined: false, reason: "already_tracked" };
    }

    await client.query(
      `INSERT INTO "drizzle"."__drizzle_migrations" ("hash", "created_at") VALUES ($1, $2)`,
      [initial.hash, initial.folderMillis]
    );
    await client.query("COMMIT");
    return { baselined: true, reason: "baselined_initial_schema" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
