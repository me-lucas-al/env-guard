import type { AuditSource } from "@env-guard/db";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectsService } from "@/slices/projects/projects.service";
import type { AuditLogView, AuditRepository } from "./audit.repository";

export interface AuditQueryParams {
  source?: string | null;
  projectSlug?: string | null;
  actor?: string | null;
  action?: string | null;
  limit?: number;
}

export class AuditService {
  constructor(
    private readonly auditRepository: AuditRepository,
    private readonly projectsService: ProjectsService
  ) {}

  async listAuditEvents(actor: AuthUser, query: AuditQueryParams): Promise<AuditLogView[]> {
    const source: AuditSource | undefined =
      query.source === "WEB" || query.source === "MCP" ? query.source : undefined;
    const projectSlug = query.projectSlug?.trim() || undefined;
    const actorQuery = query.actor?.trim() || undefined;
    const action = query.action?.trim() || undefined;

    let projectIds: string[] | undefined;
    if (actor.globalRole !== "ADMIN") {
      const allowedProjects = await this.projectsService.listProjects(actor);
      projectIds = allowedProjects.map((item) => item.id);
    }

    return this.auditRepository.listEvents({
      projectIds,
      projectSlug,
      actorQuery,
      source,
      action,
      limit: query.limit ?? 150
    });
  }
}
