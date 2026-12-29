import { z } from "zod";

export const environmentTypeSchema = z.enum(["development", "staging", "production"]);
export const roleSchema = z.enum(["ADMIN", "DEVELOPER", "VIEWER"]);

export const updateGlobalRoleSchema = z.object({
  userId: z.string().uuid(),
  globalRole: roleSchema
});

export const upsertProjectMemberSchema = z.object({
  userId: z.string().uuid(),
  role: roleSchema,
  allowedEnvironments: z.array(environmentTypeSchema).min(1)
});

export type UpdateGlobalRoleInput = z.infer<typeof updateGlobalRoleSchema>;
export type UpsertProjectMemberInput = z.infer<typeof upsertProjectMemberSchema>;
