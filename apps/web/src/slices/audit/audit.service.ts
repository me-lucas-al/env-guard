import type { AuditSource, EnvironmentType } from "@env-guard/db";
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

function readEventEnvironment(metadata: Record<string, unknown>): EnvironmentType | null {
  const env = metadata.environment;
  if (env === "development" || env === "staging" || env === "production") {
    return env;
  }
  return null;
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
    const allowedEnvsByProject = new Map<string, EnvironmentType[]>();
    if (actor.globalRole !== "ADMIN") {
      const allowedProjects = await this.projectsService.listProjects(actor);
      projectIds = allowedProjects.map((item) => item.id);
      for (const item of allowedProjects) {
        allowedEnvsByProject.set(item.id, item.allowedEnvironments);
      }
    }

    const events = await this.auditRepository.listEvents({
      projectIds,
      projectSlug,
      actorQuery,
      source,
      action,
      limit: query.limit ?? 150
    });

    if (actor.globalRole === "ADMIN") {
      return events;
    }

    return events.filter((event) => {
      const env = readEventEnvironment(event.metadata);
      if (!env || !event.projectId) {
        return true;
      }
      const allowed = allowedEnvsByProject.get(event.projectId) ?? [];
      return allowed.includes(env);
    });
  }
}
