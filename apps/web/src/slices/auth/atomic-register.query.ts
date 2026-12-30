import type { DatabaseClient, GlobalRole } from "@env-guard/db";
import { eq, sql, users } from "@env-guard/db";
import { ConflictError, ForbiddenError } from "@/shared/errors/app-error";
import type { AtomicRegisterInput, AuthUser } from "./auth.repository";

const REGISTER_LOCK_ID = 74190231;

export async function runAtomicRegisterTransaction(
  db: DatabaseClient,
  input: AtomicRegisterInput
): Promise<AuthUser> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${REGISTER_LOCK_ID})`);
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (existing) {
      throw new ConflictError("Este e-mail já está cadastrado");
    }

    const [countRow] = await tx.select({ count: sql<number>`count(*)::int` }).from(users);
    const total = countRow?.count ?? 0;
    if (total > 0 && !input.allowNonFirstRegistration) {
      throw new ForbiddenError("O cadastro público está desabilitado");
    }

    const globalRole: GlobalRole = total === 0 ? "ADMIN" : "DEVELOPER";
    const [created] = await tx
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        globalRole
      })
      .returning();
    if (!created) {
      throw new Error("Failed to create user record");
    }
    return {
      id: created.id,
      name: created.name,
      email: created.email,
      globalRole: created.globalRole
    };
  });
}
