"use client";

import { Ban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { McpTokenDto } from "@/types/api";

interface TokensTableProps {
  tokens: McpTokenDto[];
  onRevokeToken: (tokenId: string) => void;
}

export function TokensTable({ tokens, onRevokeToken }: TokensTableProps) {
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <th className="p-3">NAME</th>
            <th className="p-3">PREFIX</th>
            <th className="p-3">PROJECT</th>
            <th className="p-3">ENVIRONMENTS</th>
            <th className="p-3">SCOPES</th>
            <th className="p-3">EXPIRES</th>
            <th className="p-3 text-right">STATUS</th>
          </tr>
        </thead>
        <tbody>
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
                        {env}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="p-3 font-mono">{token.scopes.join(", ")}</td>
                <td className="p-3 font-mono text-[var(--text-secondary)]">
                  {new Date(token.expiresAt).toLocaleDateString()}
                </td>
                <td className="p-3 text-right">
                  {token.revokedAt ? (
                    <Badge variant="production">Revoked</Badge>
                  ) : isExpired ? (
                    <Badge variant="amber">Expired</Badge>
                  ) : (
                    <Button size="sm" variant="danger" onClick={() => onRevokeToken(token.id)}>
                      <Ban className="h-3 w-3" />
                      Revoke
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
