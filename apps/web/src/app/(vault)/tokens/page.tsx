"use client";

import { Copy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CreateTokenForm } from "@/components/tokens/create-token-form";
import { TokensTable } from "@/components/tokens/tokens-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VaultShell } from "@/components/vault/vault-shell";
import { useSessionUser } from "@/hooks/use-session-user";
import { apiRequest } from "@/shared/http/api-client";
import type { McpTokenDto, ProjectSummaryDto } from "@/types/api";

export default function TokensPage() {
  const { user, loading } = useSessionUser();
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [tokens, setTokens] = useState<McpTokenDto[]>([]);
  const [freshToken, setFreshToken] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [projRes, tokRes] = await Promise.all([
      apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects"),
      apiRequest<{ tokens: McpTokenDto[] }>("/api/tokens")
    ]);
    setProjects(projRes.projects);
    setTokens(tokRes.tokens);
  }, []);

  useEffect(() => {
    if (user) {
      loadData().catch(() => {});
    }
  }, [user, loadData]);

  if (loading || !user) return null;

  const revokeTokenById = async (tokenId: string) => {
    try {
      await apiRequest(`/api/tokens/${tokenId}`, { method: "DELETE" });
      await loadData();
    } catch {
      return;
    }
  };

  const copyFreshToken = async () => {
    if (!freshToken) return;
    try {
      await navigator.clipboard.writeText(freshToken);
    } catch {
      return;
    }
  };

  return (
    <VaultShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">MCP API Tokens</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Scoped tokens stored as SHA-256 hashes for automatic `.env` sync via `@env-guard/mcp`.
          </p>
        </div>

        <CreateTokenForm
          projects={projects}
          onTokenCreated={(plain) => {
            setFreshToken(plain);
            loadData().catch(() => {});
          }}
        />

        {freshToken && (
          <Card className="border-amber-500/40 bg-amber-500/5 p-4">
            <p className="mb-2 text-xs font-semibold text-amber-400">
              Copy this token now — it will never be shown again:
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded border bg-[var(--bg-subtle)] p-2 font-mono text-xs">
                {freshToken}
              </code>
              <Button size="sm" variant="outline" onClick={copyFreshToken}>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
            </div>
          </Card>
        )}

        <TokensTable tokens={tokens} onRevokeToken={revokeTokenById} />
      </div>
    </VaultShell>
  );
}
