import type { DatabaseClient } from "@env-guard/db";
import { and, eq, gt, projectUnlockSessions } from "@env-guard/db";
import type { UnlockSessionRecord, UnlockSessionRepository } from "./unlock-sessions.repository";

export class DrizzleUnlockSessionRepository implements UnlockSessionRepository {
  constructor(private readonly db: DatabaseClient) {}

  async createUnlockSession(input: {
    userId: string;
    projectId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.insert(projectUnlockSessions).values(input);
  }

  async findValidUnlockSession(
    userId: string,
    projectId: string,
    tokenHash: string,
    now: Date
  ): Promise<UnlockSessionRecord | null> {
    const [row] = await this.db
      .select()
      .from(projectUnlockSessions)
      .where(
        and(
          eq(projectUnlockSessions.userId, userId),
          eq(projectUnlockSessions.projectId, projectId),
          eq(projectUnlockSessions.tokenHash, tokenHash),
          gt(projectUnlockSessions.expiresAt, now)
        )
      )
      .limit(1);
    return row ?? null;
  }

  async deleteUnlockSessions(userId: string, projectId: string): Promise<void> {
    await this.db
      .delete(projectUnlockSessions)
      .where(
        and(
          eq(projectUnlockSessions.userId, userId),
          eq(projectUnlockSessions.projectId, projectId)
        )
      );
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.db.delete(projectUnlockSessions).where(eq(projectUnlockSessions.userId, userId));
  }
}
