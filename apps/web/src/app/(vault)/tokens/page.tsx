"use client";

import { useCallback, useEffect, useState } from "react";
import { CreateTokenForm } from "@/components/tokens/create-token-form";
import { FreshTokenBanner } from "@/components/tokens/fresh-token-banner";
import { TokensTable } from "@/components/tokens/tokens-table";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import type { McpTokenDto, ProjectSummaryDto } from "@/types/api";

export default function TokensPage() {
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [tokens, setTokens] = useState<McpTokenDto[]>([]);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setErrorMessage(null);
    try {
      const [projRes, tokRes] = await Promise.all([
        apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects"),
        apiRequest<{ tokens: McpTokenDto[] }>("/api/tokens")
      ]);
      setProjects(projRes.projects);
      setTokens(tokRes.tokens);
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao carregar tokens MCP."
      );
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const revokeTokenById = async (tokenId: string) => {
    setErrorMessage(null);
    try {
      await apiRequest(`/api/tokens/${tokenId}`, { method: "DELETE" });
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao revogar o token."
      );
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
      {errorMessage && (
        <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
          {errorMessage}
        </p>
      )}
      <CreateTokenForm
        projects={projects}
        onTokenCreated={(plain) => {
          setFreshToken(plain);
          loadData();
        }}
      />
      {freshToken && <FreshTokenBanner token={freshToken} />}
      <TokensTable tokens={tokens} onRevokeToken={revokeTokenById} />
    </div>
  );
}
