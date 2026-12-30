import { z } from "zod";
import { ValidationError } from "@/shared/errors/app-error";

const uuidSchema = z.string().uuid();

export function assertUuidParam(value: string | null | undefined, fieldName: string): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError(`UUID inválido para '${fieldName}'`);
  }
  return parsed.data;
}
