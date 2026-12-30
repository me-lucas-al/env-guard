import argon2 from "argon2";

export interface PasswordHasher {
  hashPassword(plainPassword: string): Promise<string>;
  verifyPassword(plainPassword: string, storedHash: string): Promise<boolean>;
}

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4
} as const;

export class Argon2PasswordHasher implements PasswordHasher {
  async hashPassword(plainPassword: string): Promise<string> {
    if (!plainPassword) {
      throw new Error("Password cannot be empty");
    }
    return argon2.hash(plainPassword, ARGON2_OPTIONS);
  }

  async verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
    if (!plainPassword || !storedHash) {
      return false;
    }
    try {
      return await argon2.verify(storedHash, plainPassword);
    } catch {
      return false;
    }
  }
}
