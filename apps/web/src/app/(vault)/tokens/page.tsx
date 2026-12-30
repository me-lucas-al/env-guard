"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CreateTokenForm } from "@/components/tokens/create-token-form";
import { TokensTable } from "@/components/tokens/tokens-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiRequest } from "@/shared/http/api-client";
import type { McpTokenDto, ProjectSummaryDto } from "@/types/api";

export default function TokensPage() {
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [tokens, setTokens] = useState<McpTokenDto[]>([]);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const loadData = useCallback(async () => {
    const [projRes, tokRes] = await Promise.all([
      apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects"),
      apiRequest<{ tokens: McpTokenDto[] }>("/api/tokens")
    ]);
    setProjects(projRes.projects);
    setTokens(tokRes.tokens);
  }, []);

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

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
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      return;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tokens MCP</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Tokens com escopo armazenados como hash SHA-256 para sincronização automática de{" "}
          <code className="font-mono">.env</code> via{" "}
          <code className="font-mono">@env-guard/mcp</code>.
        </p>
      </div>

      <CreateTokenForm
        projects={projects}
        onTokenCreated={(plain) => {
          setFreshToken(plain);
          setCopiedToken(false);
          loadData().catch(() => {});
        }}
      />

      {freshToken && (
        <Card className="border-[var(--badge-amber-border)] bg-[var(--badge-amber-bg)] p-4">
          <p className="mb-2 text-xs font-semibold text-[var(--badge-amber-text)]">
            Copie este token agora — ele não será exibido novamente:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded border bg-[var(--bg-subtle)] p-2 font-mono text-xs">
              {freshToken}
            </code>
            <Button size="sm" variant="outline" onClick={copyFreshToken}>
              {copiedToken ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedToken ? "Copiado" : "Copiar"}
            </Button>
          </div>
        </Card>
      )}

      <TokensTable tokens={tokens} onRevokeToken={revokeTokenById} />
    </div>
  );
}
