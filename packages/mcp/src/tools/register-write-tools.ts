import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { EnvGuardApiClient, EnvSyncService } from "../types.js";

const environmentSchema = z.enum(["development", "staging", "production"]);

export function registerWriteTools(
  server: McpServer,
  apiClient: EnvGuardApiClient,
  syncService: EnvSyncService
): void {
  server.tool(
    "sync_env_file",
    "Download .env from Env Guard into its configured folder with automatic .env.bak backup",
    {
      projectSlug: z.string().min(1),
      environment: environmentSchema,
      folderPath: z.string().default("."),
      fileName: z.string().default(".env")
    },
    async ({ projectSlug, environment, folderPath, fileName }) => {
      const remote = await apiClient.fetchEnvFile(projectSlug, environment, folderPath, fileName);
      const result = await syncService.syncRemoteToLocal(
        remote.folderPath,
        remote.fileName,
        remote.variables
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ...result, version: remote.version }, null, 2)
          }
        ]
      };
    }
  );

  server.tool(
    "push_env_changes",
    "Upload local .env variables to Env Guard (requires write token scope)",
    {
      projectSlug: z.string().min(1),
      environment: environmentSchema,
      folderPath: z.string().default("."),
      fileName: z.string().default(".env")
    },
    async ({ projectSlug, environment, folderPath, fileName }) => {
      const localVariables = await syncService.readLocalEntries(folderPath, fileName);
      const result = await apiClient.pushEnvFile({
        projectSlug,
        environment,
        folderPath,
        fileName,
        variables: localVariables
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );

  server.tool(
    "generate_env_example",
    "Write .env.example with keys only into the target folder",
    {
      projectSlug: z.string().min(1),
      environment: environmentSchema,
      folderPath: z.string().default("."),
      fileName: z.string().default(".env")
    },
    async ({ projectSlug, environment, folderPath, fileName }) => {
      const remote = await apiClient.fetchEnvFile(projectSlug, environment, folderPath, fileName);
      const examplePath = await syncService.writeEnvExample(remote.folderPath, remote.variables);
      return {
        content: [{ type: "text", text: JSON.stringify({ examplePath }, null, 2) }]
      };
    }
  );
}
