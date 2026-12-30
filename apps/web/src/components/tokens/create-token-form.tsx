"use client";

import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCreateTokenForm } from "@/hooks/use-create-token-form";
import type { ProjectSummaryDto } from "@/types/api";

interface CreateTokenFormProps {
  projects: ProjectSummaryDto[];
  onTokenCreated: (plainToken: string) => void;
}

export function CreateTokenForm({ projects, onTokenCreated }: CreateTokenFormProps) {
  const form = useCreateTokenForm(projects, onTokenCreated);

  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold">Generate Scoped MCP Token</h2>
      <form onSubmit={form.issueToken} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Token label"
            value={form.name}
            onChange={(e) => form.setName(e.target.value)}
            required
          />
          <select
            value={form.selected?.slug ?? ""}
            onChange={(e) => form.selectProject(e.target.value)}
            className="h-9 rounded-md border bg-[var(--bg-subtle)] px-3 text-sm"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name} ({p.slug})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="font-medium text-[var(--text-secondary)]">Environments:</span>
          {form.allowedEnvs.map((env) => (
            <label key={env} className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.envs.includes(env)}
                onChange={() => form.toggleEnv(env)}
              />
              {env}
            </label>
          ))}
          {form.canGrantWrite && (
            <label className="ml-4 inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.allowWrite}
                onChange={(e) => form.setAllowWrite(e.target.checked)}
              />
              Allow push (write scope)
            </label>
          )}
        </div>
        {form.errorMessage && <p className="text-xs text-rose-400">{form.errorMessage}</p>}
        <Button type="submit" size="sm" disabled={form.submitting || !form.selected}>
          <KeyRound className="h-3.5 w-3.5" />
          {form.submitting ? "Generating..." : "Create MCP Token"}
        </Button>
      </form>
    </Card>
  );
}
