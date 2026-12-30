export interface UnlockSessionRecord {
  id: string;
  userId: string;
  projectId: string;
  expiresAt: Date;
}

export interface UnlockSessionRepository {
  createUnlockSession(input: {
    userId: string;
    projectId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findValidUnlockSession(
    userId: string,
    projectId: string,
    tokenHash: string,
    now: Date
  ): Promise<UnlockSessionRecord | null>;
  deleteUnlockSessions(userId: string, projectId: string): Promise<void>;
  deleteAllForUser(userId: string): Promise<void>;
}
