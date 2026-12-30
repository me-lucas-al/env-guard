"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectSummaryDto } from "@/types/api";

const AUDIT_ACTIONS = [
  "MCP_SYNC",
  "MCP_DIFF",
  "MCP_PUSH",
  "MCP_ACCESS_DENIED",
  "ENV_FILE_CREATED",
  "ENV_FILE_UPDATED",
  "ENV_FILE_VIEWED",
  "ENV_ROLLBACK",
  "PROJECT_UNLOCKED",
  "UNLOCK_FAILED",
  "PROJECT_LOCKED",
  "MCP_TOKEN_CREATED",
  "MCP_TOKEN_REVOKED",
  "USER_LOGIN",
  "USER_REGISTERED",
  "USER_ROLE_UPDATED"
];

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
        {(["ALL", "WEB", "MCP"] as const).map((option) => (
          <Button
            key={option}
            size="sm"
            variant={source === option ? "primary" : "outline"}
            onClick={() => onChangeSource(option)}
          >
            {option}
          </Button>
        ))}
      </div>
      <select
        aria-label="Filter by project"
        value={projectSlug}
        onChange={(e) => onChangeProjectSlug(e.target.value)}
        className="h-8 rounded-md border bg-[var(--bg-subtle)] px-2.5 text-xs"
      >
        <option value="">All projects</option>
        {projects.map((p) => (
          <option key={p.id} value={p.slug}>
            {p.slug}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by action"
        value={action}
        onChange={(e) => onChangeAction(e.target.value)}
        className="h-8 rounded-md border bg-[var(--bg-subtle)] px-2.5 text-xs font-mono"
      >
        <option value="">All actions</option>
        {AUDIT_ACTIONS.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <Input
        aria-label="Filter by actor"
        value={actor}
        onChange={(e) => onChangeActor(e.target.value)}
        placeholder="Filter actor email or name..."
        className="h-8 w-52 text-xs"
      />
    </div>
  );
}
