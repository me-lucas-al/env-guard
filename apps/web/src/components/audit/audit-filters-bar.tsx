"use client";

import { AUDIT_ACTIONS, AUDIT_SOURCE_OPTIONS } from "@/components/audit/audit-filter-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectSummaryDto } from "@/types/api";

interface AuditFiltersBarProps {
  projects: ProjectSummaryDto[];
  source: "ALL" | "WEB" | "MCP";
  projectSlug: string;
  action: string;
  actor: string;
  onChangeSource: (value: "ALL" | "WEB" | "MCP") => void;
  onChangeProjectSlug: (value: string) => void;
  onChangeAction: (value: string) => void;
  onChangeActor: (value: string) => void;
}

export function AuditFiltersBar({
  projects,
  source,
  projectSlug,
  action,
  actor,
  onChangeSource,
  onChangeProjectSlug,
  onChangeAction,
  onChangeActor
}: AuditFiltersBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex gap-1">
        {AUDIT_SOURCE_OPTIONS.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={source === option.value ? "primary" : "outline"}
            onClick={() => onChangeSource(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <select
        aria-label="Filtrar por projeto"
        value={projectSlug}
        onChange={(e) => onChangeProjectSlug(e.target.value)}
        className="h-8 rounded-md border bg-[var(--bg-subtle)] px-2.5 text-xs"
      >
        <option value="">Todos os projetos</option>
        {projects.map((p) => (
          <option key={p.id} value={p.slug}>
            {p.slug}
          </option>
        ))}
      </select>
      <select
        aria-label="Filtrar por ação"
        value={action}
        onChange={(e) => onChangeAction(e.target.value)}
        className="h-8 rounded-md border bg-[var(--bg-subtle)] px-2.5 text-xs font-mono"
      >
        <option value="">Todas as ações</option>
        {AUDIT_ACTIONS.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <Input
        aria-label="Filtrar por ator"
        value={actor}
        onChange={(e) => onChangeActor(e.target.value)}
        placeholder="Filtrar ator por e-mail ou nome..."
        className="h-8 w-56 text-xs"
      />
    </div>
  );
}
