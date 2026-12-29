import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { environments } from "./projects.js";
import { users } from "./users.js";

export const envFiles = pgTable(
  "env_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    environmentId: uuid("environment_id")
      .notNull()
      .references(() => environments.id, { onDelete: "cascade" }),
    folderPath: text("folder_path").notNull().default("."),
    fileName: text("file_name").notNull().default(".env"),
    currentVersion: integer("current_version").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("env_files_env_folder_file_idx").on(
      table.environmentId,
      table.folderPath,
      table.fileName
    )
  ]
);

export const envVariables = pgTable(
  "env_variables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    envFileId: uuid("env_file_id")
      .notNull()
      .references(() => envFiles.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    encryptedValue: text("encrypted_value").notNull(),
    iv: text("iv").notNull(),
    authTag: text("auth_tag").notNull(),
    description: text("description").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("env_variables_file_key_idx").on(table.envFileId, table.key),
    index("env_variables_key_idx").on(table.key)
  ]
);

export const envFileVersions = pgTable(
  "env_file_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    envFileId: uuid("env_file_id")
      .notNull()
      .references(() => envFiles.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    encryptedSnapshot: text("encrypted_snapshot").notNull(),
    iv: text("iv").notNull(),
    authTag: text("auth_tag").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("env_file_versions_file_version_idx").on(table.envFileId, table.versionNumber)
  ]
);

export type EnvFileRecord = typeof envFiles.$inferSelect;
export type EnvVariableRecord = typeof envVariables.$inferSelect;
export type EnvFileVersionRecord = typeof envFileVersions.$inferSelect;
