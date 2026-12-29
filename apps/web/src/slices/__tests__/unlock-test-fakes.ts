import type {
  UnlockSessionRecord,
  UnlockSessionRepository
} from "@/slices/projects/unlock-sessions.repository";

export class InMemoryUnlockSessionRepository implements UnlockSessionRepository {
  private readonly rows = new Map<string, UnlockSessionRecord & { tokenHash: string }>();

  async createUnlockSession(input: {
    userId: string;
    projectId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    this.rows.set(input.tokenHash, { id: input.tokenHash, ...input });
  }

  async findValidUnlockSession(
    userId: string,
    projectId: string,
    tokenHash: string,
    now: Date
  ): Promise<UnlockSessionRecord | null> {
    const found = this.rows.get(tokenHash);
    if (
      !found ||
      found.userId !== userId ||
      found.projectId !== projectId ||
      found.expiresAt <= now
    ) {
      return null;
    }
    return found;
  }

  async deleteUnlockSessions(userId: string, projectId: string): Promise<void> {
    for (const [key, value] of this.rows) {
      if (value.userId === userId && value.projectId === projectId) {
        this.rows.delete(key);
      }
    }
  }

  async deleteAllForUser(userId: string): Promise<void> {
    for (const [key, value] of this.rows) {
      if (value.userId === userId) {
        this.rows.delete(key);
      }
    }
  }
}
