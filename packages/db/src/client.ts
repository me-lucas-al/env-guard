import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.js";

export type DatabaseClient = ReturnType<typeof createDatabaseClient>;

export function createDatabasePool(connectionString?: string): Pool {
  const url = connectionString ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is required");
  }
  return new Pool({ connectionString: url });
}

export function createDatabaseClient(pool: Pool) {
  return drizzle({ client: pool, schema });
}
