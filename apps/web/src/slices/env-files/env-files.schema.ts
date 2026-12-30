import { z } from "zod";
import { environmentTypeSchema } from "@/slices/team/team.schema";

const SAFE_FOLDER_REGEX = /^(?:\.|[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)$/;
const SAFE_FILE_REGEX = /^\.env(\.[A-Za-z0-9_-]+)*$/;
const ENV_KEY_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/;

function isNormalizedRelativeFolder(value: string): boolean {
  if (!SAFE_FOLDER_REGEX.test(value)) {
    return false;
  }
  if (value === ".") {
    return true;
  }
  return value.split("/").every((segment) => segment !== "." && segment !== "..");
}

export const folderPathSchema = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .refine(isNormalizedRelativeFolder, {
    message: "O caminho da pasta deve ser relativo e normalizado, sem segmentos '.' ou '..'"
  });

export const envFileNameSchema = z
  .string()
  .trim()
  .regex(SAFE_FILE_REGEX, "O nome do arquivo deve começar com .env (ex.: .env, .env.local)");

export const createEnvFileSchema = z.object({
  environment: environmentTypeSchema,
  folderPath: folderPathSchema.default("."),
  fileName: envFileNameSchema.default(".env")
});

export const envVariableInputSchema = z.object({
  key: z.string().trim().regex(ENV_KEY_REGEX, "Chave de variável de ambiente inválida"),
  value: z.string().max(65_536),
  description: z.string().trim().max(240).optional().default("")
});

export const saveEnvVariablesSchema = z.object({
  variables: z.array(envVariableInputSchema).max(1000)
});

export const importRawEnvSchema = z.object({
  rawContent: z.string().max(200_000)
});

export const rollbackVersionSchema = z.object({
  versionNumber: z.number().int().positive()
});

export const mcpPushSchema = z.object({
  projectSlug: z.string().min(1),
  environment: environmentTypeSchema,
  folderPath: folderPathSchema.default("."),
  fileName: envFileNameSchema.default(".env"),
  variables: z.array(envVariableInputSchema).max(1000)
});
