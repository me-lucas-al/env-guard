"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VaultShell } from "@/components/vault/vault-shell";
import { useSessionUser } from "@/hooks/use-session-user";
import { apiRequest } from "@/shared/http/api-client";
import type { AuditLogDto } from "@/types/api";

export default function AuditPage() {
  const { user, loading } = useSessionUser();
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "WEB" | "MCP">("ALL");
  const [logs, setLogs] = useState<AuditLogDto[]>([]);

  const loadAudit = useCallback(async () => {
    const query = sourceFilter === "ALL" ? "" : `?source=${sourceFilter}`;
    const res = await apiRequest<{ logs: AuditLogDto[] }>(`/api/audit${query}`);
    setLogs(res.logs);
  }, [sourceFilter]);

  useEffect(() => {
    if (user) {
      loadAudit().catch(() => {});
    }
  }, [user, loadAudit]);

  if (loading || !user) return null;

  return (
    <VaultShell user={user}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Audit Trail</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Immutable timeline of Web and MCP vault access, unlocks, edits, rollbacks, and syncs.
            </p>
          </div>
          <div className="flex gap-1">
            {(["ALL", "WEB", "MCP"] as const).map((option) => (
              <Button
                key={option}
                size="sm"
                variant={sourceFilter === option ? "primary" : "outline"}
                onClick={() => setSourceFilter(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        </div>

        <Card className="overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                <th className="p-3">TIMESTAMP</th>
                <th className="p-3">SOURCE</th>
                <th className="p-3">ACTION</th>
                <th className="p-3">ACTOR</th>
                <th className="p-3">PROJECT</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((entry) => (
                <tr key={entry.id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-[var(--text-muted)]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <Badge variant={entry.source === "MCP" ? "amber" : "neutral"}>
                      {entry.source}
                    </Badge>
                  </td>
                  <td className="p-3 font-mono font-medium">{entry.action}</td>
                  <td className="p-3">{entry.actorEmail ?? "System"}</td>
                  <td className="p-3 font-mono text-[var(--text-secondary)]">
                    {entry.projectSlug ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </VaultShell>
  );
}
