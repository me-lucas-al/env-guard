"use client";

import { useCallback, useEffect, useState } from "react";
import { AuditFiltersBar } from "@/components/audit/audit-filters-bar";
import { AuditLogTable } from "@/components/audit/audit-log-table";
import { VaultShell } from "@/components/vault/vault-shell";
import { useSessionUser } from "@/hooks/use-session-user";
import { apiRequest } from "@/shared/http/api-client";
import type { AuditLogDto, ProjectSummaryDto } from "@/types/api";

export default function AuditPage() {
  const { user, loading } = useSessionUser();
  const [source, setSource] = useState<"ALL" | "WEB" | "MCP">("ALL");
  const [projectSlug, setProjectSlug] = useState("");
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [logs, setLogs] = useState<AuditLogDto[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects")
      .then((res) => setProjects(res.projects))
      .catch(() => {});
  }, [user]);

  const loadAudit = useCallback(async () => {
    const params = new URLSearchParams();
    if (source !== "ALL") params.set("source", source);
    if (projectSlug) params.set("projectSlug", projectSlug);
    if (action) params.set("action", action);
    if (actor.trim()) params.set("actor", actor.trim());
    const qs = params.toString();
    const res = await apiRequest<{ logs: AuditLogDto[] }>(`/api/audit${qs ? `?${qs}` : ""}`);
    setLogs(res.logs);
  }, [source, projectSlug, action, actor]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      loadAudit().catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [user, loadAudit]);

  if (loading || !user) return null;

  return (
    <VaultShell user={user}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Trail</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Immutable timeline of Web and MCP vault access, unlocks, edits, rollbacks, and syncs.
          </p>
        </div>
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
    </VaultShell>
  );
}
