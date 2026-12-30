import type { DatabaseClient } from "@env-guard/db";
import { and, auditLogs, desc, eq, ilike, inArray, or, projects, users } from "@env-guard/db";
import type {
  AuditEntryInput,
  AuditFilter,
  AuditLogView,
  AuditRepository
} from "./audit.repository";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class DrizzleAuditRepository implements AuditRepository {
  constructor(private readonly db: DatabaseClient) {}

  async recordEvent(input: AuditEntryInput): Promise<void> {
    await this.db.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      projectId: input.projectId,
      source: input.source,
      action: input.action,
      metadata: input.metadata ?? {}
    });
  }

  async listEvents(filter: AuditFilter): Promise<AuditLogView[]> {
    const conditions = [];
    if (filter.projectIds) {
      if (filter.projectIds.length === 0) {
        return [];
      }
      conditions.push(inArray(auditLogs.projectId, filter.projectIds));
    }
    if (filter.projectSlug) {
      conditions.push(eq(projects.slug, filter.projectSlug));
    }
    if (filter.actorQuery) {
      const pattern = `%${escapeLikePattern(filter.actorQuery.trim())}%`;
      conditions.push(or(ilike(users.email, pattern), ilike(users.name, pattern)));
    }
    if (filter.source) {
      conditions.push(eq(auditLogs.source, filter.source));
    }
    if (filter.action) {
      conditions.push(eq(auditLogs.action, filter.action));
    }

    const rows = await this.db
      .select({
        id: auditLogs.id,
        actorName: users.name,
        actorEmail: users.email,
        projectId: auditLogs.projectId,
        projectSlug: projects.slug,
        source: auditLogs.source,
        action: auditLogs.action,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .leftJoin(projects, eq(auditLogs.projectId, projects.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(auditLogs.createdAt))
      .limit(filter.limit ?? 100);

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString()
    }));
  }
}
