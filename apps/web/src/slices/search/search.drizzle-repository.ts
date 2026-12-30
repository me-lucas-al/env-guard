import type { DatabaseClient } from "@env-guard/db";
import {
  and,
  envFiles,
  envVariables,
  environments,
  eq,
  ilike,
  inArray,
  or,
  projects
} from "@env-guard/db";
import type { GlobalKeySearchHit, SearchRepository, SearchScope } from "./search.repository";

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}

export class DrizzleSearchRepository implements SearchRepository {
  constructor(private readonly db: DatabaseClient) {}

  async searchKeys(query: string, scopes: SearchScope[]): Promise<GlobalKeySearchHit[]> {
    const trimmed = query.trim();
    const activeScopes = scopes.filter((scope) => scope.allowedEnvironments.length > 0);
    if (!trimmed || activeScopes.length === 0) {
      return [];
    }

    const scopeClauses = activeScopes.map((scope) =>
      and(eq(projects.id, scope.projectId), inArray(environments.type, scope.allowedEnvironments))
    );
    const escapedTerm = escapeLikePattern(trimmed);

    return this.db
      .select({
        key: envVariables.key,
        projectSlug: projects.slug,
        projectName: projects.name,
        environment: environments.type,
        folderPath: envFiles.folderPath,
        fileName: envFiles.fileName,
        fileId: envFiles.id
      })
      .from(envVariables)
      .innerJoin(envFiles, eq(envVariables.envFileId, envFiles.id))
      .innerJoin(environments, eq(envFiles.environmentId, environments.id))
      .innerJoin(projects, eq(environments.projectId, projects.id))
      .where(and(or(...scopeClauses), ilike(envVariables.key, `%${escapedTerm}%`)))
      .limit(50);
  }
}
