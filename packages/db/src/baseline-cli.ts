import path from "node:path";
import { baselineLegacyMigrations } from "./baseline.js";
import { createDatabasePool } from "./client.js";

async function runBaselineCli(): Promise<void> {
  const pool = createDatabasePool();
  const migrationsFolder = path.resolve(import.meta.dirname, "../drizzle");
  try {
    const result = await baselineLegacyMigrations(pool, migrationsFolder);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } finally {
    await pool.end();
  }
}

runBaselineCli().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
