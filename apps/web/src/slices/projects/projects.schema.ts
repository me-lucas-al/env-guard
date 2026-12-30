import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, "O nome do projeto deve ter pelo menos 2 caracteres").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "O slug deve usar apenas letras minúsculas, números e hifens"
    )
    .min(2)
    .max(60),
  description: z.string().trim().max(240).optional().default("")
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(240).optional()
});

export const unlockProjectSchema = z.object({
  password: z.string().min(1, "A senha é obrigatória").max(128)
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type UnlockProjectInput = z.infer<typeof unlockProjectSchema>;
