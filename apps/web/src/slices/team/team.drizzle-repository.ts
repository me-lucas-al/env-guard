import type { DatabaseClient, EnvironmentType, GlobalRole, ProjectRole } from "@env-guard/db";
import { and, eq, projectMembers, sql, users } from "@env-guard/db";
import { ValidationError } from "@/shared/errors/app-error";
import type { ProjectMemberSummary, TeamRepository, TeamUserSummary } from "./team.repository";

const ADMIN_ROLE_LOCK_ID = 74190232;

export class DrizzleTeamRepository implements TeamRepository {
  constructor(private readonly db: DatabaseClient) {}

  async listAllUsers(): Promise<TeamUserSummary[]> {
    const rows = await this.db.select().from(users);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      globalRole: row.globalRole,
      createdAt: row.createdAt.toISOString()
    }));
  }

  async countAdmins(): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.globalRole, "ADMIN"));
    return row?.count ?? 0;
  }

  async updateUserGlobalRole(
    userId: string,
    globalRole: GlobalRole
  ): Promise<TeamUserSummary | null> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${ADMIN_ROLE_LOCK_ID})`);
      const [target] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!target) return null;
      if (target.globalRole === "ADMIN" && globalRole !== "ADMIN") {
        const [countRow] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(users)
          .where(eq(users.globalRole, "ADMIN"));
        if ((countRow?.count ?? 0) <= 1) {
          throw new ValidationError("Não é possível rebaixar o último administrador restante");
        }
      }
      const [updated] = await tx
        .update(users)
        .set({ globalRole })
        .where(eq(users.id, userId))
        .returning();
      if (!updated) return null;
      return {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        globalRole: updated.globalRole,
        createdAt: updated.createdAt.toISOString()
      };
    });
  }

  async listProjectMembers(projectId: string): Promise<ProjectMemberSummary[]> {
    return this.db
      .select({
        id: projectMembers.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        role: projectMembers.role,
        allowedEnvironments: projectMembers.allowedEnvironments
      })
      .from(projectMembers)
      .innerJoin(users, eq(projectMembers.userId, users.id))
      .where(eq(projectMembers.projectId, projectId));
  }

  async upsertProjectMember(input: {
    projectId: string;
    userId: string;
    role: ProjectRole;
    allowedEnvironments: EnvironmentType[];
  }): Promise<void> {
    await this.db
      .insert(projectMembers)
      .values(input)
      .onConflictDoUpdate({
        target: [projectMembers.projectId, projectMembers.userId],
        set: { role: input.role, allowedEnvironments: input.allowedEnvironments }
      });
  }

  async removeProjectMember(projectId: string, userId: string): Promise<void> {
    await this.db
      .delete(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)));
  }
}
