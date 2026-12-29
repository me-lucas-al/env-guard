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
    .transform((items) => Array.from(new Set(items)))
});

export type CreateMcpTokenInput = z.infer<typeof createMcpTokenSchema>;
