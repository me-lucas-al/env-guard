import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { EnvGuardApiClient, EnvSyncService } from "../types.js";

const environmentSchema = z.enum(["development", "staging", "production"]);

export function registerReadTools(
  server: McpServer,
  apiClient: EnvGuardApiClient,
  syncService: EnvSyncService
): void {
  server.tool("list_projects", "List projects accessible by this MCP token", {}, async () => {
    const projects = await apiClient.listProjects();
    return {
      content: [{ type: "text", text: JSON.stringify(projects, null, 2) }]
    };
  });

  server.tool(
    "list_env_files",
    "List .env files and folder paths configured in a project",
    {
      projectSlug: z.string().min(1),
      environment: environmentSchema.optional()
    },
    async ({ projectSlug, environment }) => {
      const files = await apiClient.listEnvFiles(projectSlug, environment);
      return {
        content: [{ type: "text", text: JSON.stringify(files, null, 2) }]
      };
    }
  );

  server.tool(
    "diff_env_file",
    "Compare local .env keys against Env Guard without printing secret values",
    {
      projectSlug: z.string().min(1),
      environment: environmentSchema,
      folderPath: z.string().default("."),
      fileName: z.string().default(".env")
    },
    async ({ projectSlug, environment, folderPath, fileName }) => {
      const remote = await apiClient.fetchEnvFile(
        projectSlug,
        environment,
        folderPath,
        fileName,
        "diff"
      );
      const comparison = await syncService.diffAgainstRemote(
        remote.folderPath,
        remote.fileName,
        remote.variables
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                projectSlug: remote.projectSlug,
                environment: remote.environment,
                version: remote.version,
                ...comparison
              },
              null,
              2
            )
          }
        ]
      };
    }
  );
}
