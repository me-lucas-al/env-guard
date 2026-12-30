import { afterAll, describe, expect, it } from "vitest";
import { and, eq, gt, isNull } from "drizzle-orm";
import { auditLogs, mcpTokens, projectUnlockSessions } from "../schema/index.js";
import { cleanupTestUser, createTestUserAndProject, openTestDatabase } from "./test-db.js";

const { pool, db } = openTestDatabase();

afterAll(async () => {
  await pool.end();
});

describe("PostgreSQL unlock sessions, MCP tokens, and audit logs", () => {
  it("handles active, expired, and revoked unlock sessions plus revoked MCP tokens", async () => {
    const { suffix, userId, projectId } = await createTestUserAndProject(db, "sec");
    try {
      const now = new Date();
      await db.insert(projectUnlockSessions).values([
        {
          userId,
          projectId,
          tokenHash: `active-${suffix}`,
          expiresAt: new Date(now.getTime() + 600_000)
        },
        {
          userId,
          projectId,
          tokenHash: `expired-${suffix}`,
          expiresAt: new Date(now.getTime() - 60_000)
        }
      ]);

      const valid = await db
        .select()
        .from(projectUnlockSessions)
        .where(
          and(
            eq(projectUnlockSessions.projectId, projectId),
            gt(projectUnlockSessions.expiresAt, now)
          )
        );
      expect(valid).toHaveLength(1);

      await db.delete(projectUnlockSessions).where(eq(projectUnlockSessions.projectId, projectId));
      const remaining = await db
        .select()
        .from(projectUnlockSessions)
        .where(eq(projectUnlockSessions.projectId, projectId));
      expect(remaining).toHaveLength(0);

      const [token] = await db
        .insert(mcpTokens)
        .values({
          userId,
          projectId,
          name: "Dev Agent",
          tokenPrefix: "eg_live_123456",
          tokenHash: `tok-${suffix}`,
          allowedEnvironments: ["development"],
          scopes: ["read"],
          expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        })
        .returning();

      await db.update(mcpTokens).set({ revokedAt: new Date() }).where(eq(mcpTokens.id, token!.id));
      const activeTokens = await db
        .select()
        .from(mcpTokens)
        .where(and(eq(mcpTokens.id, token!.id), isNull(mcpTokens.revokedAt)));
      expect(activeTokens).toHaveLength(0);

      await db.insert(auditLogs).values({
        actorUserId: userId,
        projectId,
        source: "MCP",
        action: "MCP_SYNC",
        metadata: { environment: "development" }
      });
    } finally {
      await cleanupTestUser(db, userId);
    }
  });
});
