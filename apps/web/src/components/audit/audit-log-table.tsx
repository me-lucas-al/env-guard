"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatEnvFileDisplayPath, formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { AuditLogDto, EnvironmentType } from "@/types/api";

interface AuditLogTableProps {
  logs: AuditLogDto[];
}

function readEnvironment(meta: Record<string, unknown>): EnvironmentType | null {
  const val = meta.environment;
  if (val === "development" || val === "staging" || val === "production") {
    return val;
  }
  return null;
}

function formatFileOrDetail(meta: Record<string, unknown>): string {
  const folder = typeof meta.folderPath === "string" ? meta.folderPath : null;
  const file = typeof meta.fileName === "string" ? meta.fileName : null;
  if (folder && file) {
    return formatEnvFileDisplayPath(folder, file);
  }
  const parts: string[] = [];
  if (typeof meta.tokenPrefix === "string") {
    parts.push(`${meta.tokenPrefix}...`);
  }
  if (typeof meta.reason === "string") {
    parts.push(meta.reason);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

export function AuditLogTable({ logs }: AuditLogTableProps) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <th className="p-3">DATA/HORA</th>
            <th className="p-3">ORIGEM</th>
            <th className="p-3">AÇÃO</th>
            <th className="p-3">ATOR</th>
            <th className="p-3">PROJETO</th>
            <th className="p-3">AMBIENTE</th>
            <th className="p-3">ARQUIVO / DETALHE</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 && (
            <tr>
              <td colSpan={7} className="p-6 text-center text-[var(--text-muted)]">
                Nenhum evento de auditoria corresponde aos filtros selecionados.
              </td>
            </tr>
          )}
          {logs.map((entry) => {
            const env = readEnvironment(entry.metadata);
            const isDenied =
              entry.action === "MCP_ACCESS_DENIED" || entry.action === "UNLOCK_FAILED";
            return (
              <tr key={entry.id} className="border-b last:border-0">
                <td className="p-3 font-mono text-[var(--text-muted)]">
                  {new Date(entry.createdAt).toLocaleString("pt-BR")}
                </td>
                <td className="p-3">
                  <Badge variant={entry.source === "MCP" ? "amber" : "neutral"}>
                    {entry.source}
                  </Badge>
                </td>
                <td
                  className={`p-3 font-mono font-medium ${isDenied ? "text-[var(--notice-error-text)]" : ""}`}
                >
                  {entry.action}
                </td>
                <td className="p-3">{entry.actorEmail ?? "Sistema"}</td>
                <td className="p-3 font-mono text-[var(--text-secondary)]">
                  {entry.projectSlug ?? "—"}
                </td>
                <td className="p-3">
                  {env ? (
                    <Badge variant={env}>{formatEnvironmentLabel(env)}</Badge>
                  ) : (
                    <span className="text-[var(--text-muted)]">—</span>
                  )}
                </td>
                <td className="p-3 font-mono text-[var(--text-secondary)]">
                  {formatFileOrDetail(entry.metadata)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
