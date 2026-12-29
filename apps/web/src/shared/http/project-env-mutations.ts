import { apiRequest } from "@/shared/http/api-client";
import type { EnvVariableDto, EnvironmentType } from "@/types/api";

export function createProjectEnvFile(
  slug: string,
  environment: EnvironmentType,
  folderPath: string,
  fileName: string
) {
  return apiRequest<{ file: { id: string } }>(`/api/projects/${slug}/env-files`, {
    method: "POST",
    body: JSON.stringify({ environment, folderPath, fileName })
  });
}

export function saveProjectEnvVariables(slug: string, fileId: string, variables: EnvVariableDto[]) {
  return apiRequest(`/api/projects/${slug}/env-files/${fileId}`, {
    method: "PUT",
    body: JSON.stringify({ variables })
  });
}

export function importProjectRawEnv(slug: string, fileId: string, rawContent: string) {
  return apiRequest(`/api/projects/${slug}/env-files/${fileId}/import`, {
    method: "POST",
    body: JSON.stringify({ rawContent })
  });
}

export function exportProjectEnvFile(slug: string, fileId: string, format: "env" | "example") {
  return apiRequest<{ fileName: string; content: string }>(
    `/api/projects/${slug}/env-files/${fileId}/export?format=${format}`
  );
}

export function rollbackProjectEnvVersion(slug: string, fileId: string, versionNumber: number) {
  return apiRequest(`/api/projects/${slug}/env-files/${fileId}/rollback`, {
    method: "POST",
    body: JSON.stringify({ versionNumber })
  });
}
