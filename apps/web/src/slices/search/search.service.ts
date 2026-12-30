import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import type { GlobalKeySearchHit, SearchRepository } from "./search.repository";

export class GlobalSearchService {
  constructor(
    private readonly searchRepository: SearchRepository,
    private readonly projectRepository: ProjectRepository
  ) {}

  async searchAllowedKeys(actor: AuthUser, query: string): Promise<GlobalKeySearchHit[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return [];
    }
    const projects = await this.projectRepository.listProjectsForUser(
      actor.id,
      actor.globalRole === "ADMIN"
    );
    const scopes = projects.map((project) => ({
      projectId: project.id,
      allowedEnvironments: project.allowedEnvironments
    }));
    return this.searchRepository.searchKeys(trimmed, scopes);
  }
}
