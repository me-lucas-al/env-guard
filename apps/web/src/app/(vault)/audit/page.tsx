"use client";

import { useCallback, useEffect, useState } from "react";
import { AuditFiltersBar } from "@/components/audit/audit-filters-bar";
import { AuditLogTable } from "@/components/audit/audit-log-table";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import type { AuditLogDto, ProjectSummaryDto } from "@/types/api";

export default function AuditPage() {
  const [source, setSource] = useState<"ALL" | "WEB" | "MCP">("ALL");
  const [projectSlug, setProjectSlug] = useState("");
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects")
      .then((res) => setProjects(res.projects))
      .catch(() => {});
  }, []);

  const loadAudit = useCallback(async () => {
    setErrorMessage(null);
    try {
      const params = new URLSearchParams();
      if (source !== "ALL") params.set("source", source);
      if (projectSlug) params.set("projectSlug", projectSlug);
      if (action) params.set("action", action);
      if (actor.trim()) params.set("actor", actor.trim());
      const qs = params.toString();
      const res = await apiRequest<{ logs: AuditLogDto[] }>(`/api/audit${qs ? `?${qs}` : ""}`);
      setLogs(res.logs);
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao carregar a trilha de auditoria."
      );
    }
  }, [source, projectSlug, action, actor]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAudit();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadAudit]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Trilha de auditoria</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Linha do tempo imutável de acessos Web e MCP ao cofre, desbloqueios, edições, restaurações
          e sincronizações.
        </p>
      </div>
      {errorMessage && (
        <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
          {errorMessage}
        </p>
      )}
      <AuditFiltersBar
        projects={projects}
        source={source}
        projectSlug={projectSlug}
        action={action}
        actor={actor}
        onChangeSource={setSource}
        onChangeProjectSlug={setProjectSlug}
        onChangeAction={setAction}
        onChangeActor={setActor}
      />
      <AuditLogTable logs={logs} />
    </div>
  );
}
