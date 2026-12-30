import type { GlobalRole } from "@env-guard/db";
import { ConflictError, ForbiddenError } from "@/shared/errors/app-error";
import type {
  AtomicRegisterInput,
  AuthRepository,
  AuthUser,
  StoredAuthUser
} from "@/slices/auth/auth.repository";

export class InMemoryAuthRepository implements AuthRepository {
  private readonly users = new Map<string, StoredAuthUser>();
  private readonly sessions = new Map<string, { userId: string; expiresAt: Date }>();
  private sequence = 0;

  async countUsers(): Promise<number> {
    return this.users.size;
  }

  async findUserByEmail(email: string): Promise<StoredAuthUser | null> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  async findUserById(userId: string): Promise<StoredAuthUser | null> {
    return this.users.get(userId) ?? null;
  }

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    globalRole: GlobalRole;
  }): Promise<AuthUser> {
    this.sequence += 1;
    const stored: StoredAuthUser = { id: `user-${this.sequence}`, ...input };
    this.users.set(stored.id, stored);
    return { id: stored.id, name: stored.name, email: stored.email, globalRole: stored.globalRole };
  }

  async registerUserAtomically(input: AtomicRegisterInput): Promise<AuthUser> {
    if (await this.findUserByEmail(input.email)) {
      throw new ConflictError("Email is already registered");
    }
    const total = this.users.size;
    if (total > 0 && !input.allowNonFirstRegistration) {
      throw new ForbiddenError("Public registration is disabled");
    }
    return this.createUser({
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      globalRole: total === 0 ? "ADMIN" : "DEVELOPER"
    });
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    this.sessions.set(input.tokenHash, { userId: input.userId, expiresAt: input.expiresAt });
  }

  async findSessionUser(tokenHash: string, now: Date): Promise<AuthUser | null> {
    const sess = this.sessions.get(tokenHash);
    if (!sess || sess.expiresAt <= now) return null;
    const user = this.users.get(sess.userId);
    return user
      ? { id: user.id, name: user.name, email: user.email, globalRole: user.globalRole }
      : null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
  }
}
