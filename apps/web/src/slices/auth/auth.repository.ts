import type { GlobalRole } from "@env-guard/db";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  globalRole: GlobalRole;
}

export interface StoredAuthUser extends AuthUser {
  passwordHash: string;
}

export interface AtomicRegisterInput {
  name: string;
  email: string;
  passwordHash: string;
  allowNonFirstRegistration: boolean;
}

export interface AuthRepository {
  countUsers(): Promise<number>;
  findUserByEmail(email: string): Promise<StoredAuthUser | null>;
  findUserById(userId: string): Promise<StoredAuthUser | null>;
  createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    globalRole: GlobalRole;
  }): Promise<AuthUser>;
  registerUserAtomically(input: AtomicRegisterInput): Promise<AuthUser>;
  createSession(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  findSessionUser(tokenHash: string, now: Date): Promise<AuthUser | null>;
  deleteSession(tokenHash: string): Promise<void>;
}
