import type {
  EnvGuardApiClient,
  McpEnvFileSummary,
  McpEnvironmentType,
  McpProjectSummary,
  McpPushInput,
  McpPushResult,
  McpSyncPayload
} from "./types.js";

const REQUEST_TIMEOUT_MS = 15_000;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function assertSecureApiUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol === "https:") {
    return rawUrl.replace(/\/+$/, "");
  }
  if (parsed.protocol === "http:" && LOCAL_HOSTS.has(parsed.hostname)) {
    return rawUrl.replace(/\/+$/, "");
  }
  throw new Error("ENV_GUARD_API_URL must use https:// for non-localhost hosts");
}

export class HttpEnvGuardApiClient implements EnvGuardApiClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = assertSecureApiUrl(baseUrl);
    this.token = token;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        ...init?.headers
      }
    });

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      const reason = errorBody.error?.message ?? `HTTP ${response.status}`;
      throw new Error(`Env Guard API error: ${reason}`);
    }

    return (await response.json()) as T;
  }

  async listProjects(): Promise<McpProjectSummary[]> {
    const result = await this.requestJson<{ projects: McpProjectSummary[] }>("/api/mcp/projects");
    return result.projects;
  }

  async listEnvFiles(
    projectSlug: string,
    environment?: McpEnvironmentType
  ): Promise<McpEnvFileSummary[]> {
    const params = new URLSearchParams({ projectSlug });
    if (environment) {
      params.set("environment", environment);
    }
    const result = await this.requestJson<{ files: McpEnvFileSummary[] }>(
      `/api/mcp/env-files?${params.toString()}`
    );
    return result.files;
  }

  async fetchEnvFile(
    projectSlug: string,
    environment: McpEnvironmentType,
    folderPath: string,
    fileName: string,
    mode: "sync" | "diff" = "sync"
  ): Promise<McpSyncPayload> {
    const params = new URLSearchParams({
      projectSlug,
      environment,
      folderPath,
      fileName,
      mode
    });
    return this.requestJson<McpSyncPayload>(`/api/mcp/sync?${params.toString()}`);
  }

  async pushEnvFile(input: McpPushInput): Promise<McpPushResult> {
    return this.requestJson<McpPushResult>("/api/mcp/push", {
      method: "POST",
      body: JSON.stringify(input)
    });
  }
}
