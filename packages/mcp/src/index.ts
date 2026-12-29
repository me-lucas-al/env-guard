#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { HttpEnvGuardApiClient } from "./api-client.js";
import { LocalEnvSyncService } from "./file-sync.js";
import { registerReadTools } from "./tools/register-read-tools.js";
import { registerWriteTools } from "./tools/register-write-tools.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function startMcpServer(): Promise<void> {
  const apiUrl = process.env.ENV_GUARD_API_URL?.trim() || "http://localhost:3000";
  const token = requireEnv("ENV_GUARD_TOKEN");
  const workspaceRoot = process.env.ENV_GUARD_WORKSPACE_ROOT?.trim() || process.cwd();

  const apiClient = new HttpEnvGuardApiClient(apiUrl, token);
  const syncService = new LocalEnvSyncService(workspaceRoot);
  const server = new McpServer({ name: "env-guard-mcp", version: "1.0.0" });

  registerReadTools(server, apiClient, syncService);
  registerWriteTools(server, apiClient, syncService);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

startMcpServer().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`env-guard-mcp failed to start: ${message}`);
  process.exit(1);
});
