import { z } from "zod";
import { environmentTypeSchema } from "@/slices/team/team.schema";

export const mcpScopeSchema = z.enum(["read", "write"]);

export const createMcpTokenSchema = z.object({
  projectSlug: z.string().trim().min(1),
  name: z.string().trim().min(2).max(80),
  allowedEnvironments: z
    .array(environmentTypeSchema)
    .min(1)
    .transform((items) => Array.from(new Set(items))),
  scopes: z
    .array(mcpScopeSchema)
    .min(1)
    .transform((items) => Array.from(new Set(items))),
  expiresInDays: z.number().int().min(1).max(365).default(30),
  password: z.string().min(1).max(128).optional()
});

export type CreateMcpTokenInput = z.output<typeof createMcpTokenSchema>;
