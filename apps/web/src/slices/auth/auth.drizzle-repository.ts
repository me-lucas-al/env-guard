import type { DatabaseClient, GlobalRole } from "@env-guard/db";
import { and, eq, gt, sessions, sql, users } from "@env-guard/db";
import { runAtomicRegisterTransaction } from "./atomic-register.query";
import type {
  AtomicRegisterInput,
  AuthRepository,
  AuthUser,
  StoredAuthUser
} from "./auth.repository";

function mapStoredUser(row: typeof users.$inferSelect | undefined): StoredAuthUser | null {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    globalRole: row.globalRole,
    passwordHash: row.passwordHash
  };
}

export class DrizzleAuthRepository implements AuthRepository {
  constructor(private readonly db: DatabaseClient) {}

  async countUsers(): Promise<number> {
    const [row] = await this.db.select({ count: sql<number>`count(*)::int` }).from(users);
    return row?.count ?? 0;
  }

  async findUserByEmail(email: string): Promise<StoredAuthUser | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return mapStoredUser(row);
  }

  async findUserById(userId: string): Promise<StoredAuthUser | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    return mapStoredUser(row);
  }

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    globalRole: GlobalRole;
  }): Promise<AuthUser> {
    const [created] = await this.db.insert(users).values(input).returning();
    if (!created) throw new Error("Failed to create user record");
    return {
      id: created.id,
      name: created.name,
      email: created.email,
      globalRole: created.globalRole
    };
  }

  registerUserAtomically(input: AtomicRegisterInput): Promise<AuthUser> {
    return runAtomicRegisterTransaction(this.db, input);
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.insert(sessions).values(input);
  }

  async findSessionUser(tokenHash: string, now: Date): Promise<AuthUser | null> {
    const [row] = await this.db
      .select({ id: users.id, name: users.name, email: users.email, globalRole: users.globalRole })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);
    return row ?? null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
}
