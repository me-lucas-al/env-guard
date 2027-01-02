"use client";

import { Ban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { McpTokenDto } from "@/types/api";

interface TokensTableProps {
  tokens: McpTokenDto[];
  onRevokeToken: (tokenId: string) => void;
}

export function TokensTable({ tokens, onRevokeToken }: TokensTableProps) {
  const formatScope = (scope: string) =>
    scope === "read" ? "leitura" : scope === "write" ? "escrita" : scope;

  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <th className="p-3">NOME</th>
            <th className="p-3">PREFIXO</th>
            <th className="p-3">PROJETO</th>
            <th className="p-3">AMBIENTES</th>
            <th className="p-3">ESCOPOS</th>
            <th className="p-3">EXPIRA EM</th>
            <th className="p-3 text-right">STATUS</th>
          </tr>
        </thead>
        <tbody>
          {tokens.length === 0 && (
            <tr>
              <td colSpan={7} className="p-6 text-center text-[var(--text-muted)]">
                Nenhum token MCP emitido ainda.
              </td>
            </tr>
          )}
          {tokens.map((token) => {
            const isExpired = new Date(token.expiresAt).getTime() <= Date.now();
            return (
              <tr key={token.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{token.name}</td>
                <td className="p-3 font-mono text-[var(--accent-primary)]">
                  {token.tokenPrefix}...
                </td>
                <td className="p-3 font-mono">{token.projectSlug}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {token.allowedEnvironments.map((env) => (
                      <Badge key={env} variant={env}>
                        {formatEnvironmentLabel(env)}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="p-3 font-mono">{token.scopes.map(formatScope).join(", ")}</td>
                <td className="p-3 font-mono text-[var(--text-secondary)]">
                  {new Date(token.expiresAt).toLocaleDateString("pt-BR")}
                </td>
                <td className="p-3 text-right">
                  {token.revokedAt ? (
                    <Badge variant="production">Revogado</Badge>
                  ) : isExpired ? (
                    <Badge variant="amber">Expirado</Badge>
                  ) : (
                    <Button size="sm" variant="danger" onClick={() => onRevokeToken(token.id)}>
                      <Ban className="h-3 w-3" />
                      Revogar
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
