import type { EnvironmentType } from "@env-guard/db";

export interface GlobalKeySearchHit {
  key: string;
  projectSlug: string;
  projectName: string;
  environment: EnvironmentType;
  folderPath: string;
  fileName: string;
  fileId: string;
}

export interface SearchScope {
  projectId: string;
  allowedEnvironments: EnvironmentType[];
}

export interface SearchRepository {
  searchKeys(query: string, scopes: SearchScope[]): Promise<GlobalKeySearchHit[]>;
}
