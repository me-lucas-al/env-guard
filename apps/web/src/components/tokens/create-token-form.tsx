"use client";

import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCreateTokenForm } from "@/hooks/use-create-token-form";
import { formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { ProjectSummaryDto } from "@/types/api";

interface CreateTokenFormProps {
  projects: ProjectSummaryDto[];
  onTokenCreated: (plainToken: string) => void;
}

export function CreateTokenForm({ projects, onTokenCreated }: CreateTokenFormProps) {
  const form = useCreateTokenForm(projects, onTokenCreated);

  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold">Gerar token MCP com escopo</h2>
      <form onSubmit={form.issueToken} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Input
            aria-label="Nome do token"
            placeholder="Nome do token"
            autoComplete="off"
            value={form.name}
            onChange={(e) => form.setName(e.target.value)}
            required
          />
          <select
            aria-label="Projeto do token"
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
          <select
            aria-label="Validade do token"
            value={form.expiresInDays}
            onChange={(e) => form.setExpiresInDays(Number(e.target.value))}
            className="h-9 rounded-md border bg-[var(--bg-subtle)] px-3 text-sm"
          >
            <option value={7}>Expira em 7 dias</option>
            <option value={30}>Expira em 30 dias</option>
            <option value={90}>Expira em 90 dias</option>
          </select>
          <Input
            aria-label="Senha da conta"
            type="password"
            autoComplete="current-password"
            placeholder="Senha da conta (se o cofre estiver bloqueado)"
            value={form.password}
            onChange={(e) => form.setPassword(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="font-medium text-[var(--text-secondary)]">Ambientes:</span>
          {form.allowedEnvs.map((env) => (
            <label key={env} className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.envs.includes(env)}
                onChange={() => form.toggleEnv(env)}
              />
              {formatEnvironmentLabel(env)}
            </label>
          ))}
          {form.canGrantWrite && (
            <label className="ml-4 inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.allowWrite}
                onChange={(e) => form.setAllowWrite(e.target.checked)}
              />
              Permitir escrita (escopo de envio)
            </label>
          )}
        </div>
        {form.errorMessage && (
          <p className="text-xs font-medium text-[var(--notice-error-text)]">{form.errorMessage}</p>
        )}
        <Button type="submit" size="sm" disabled={form.submitting || !form.selected}>
          <KeyRound className="h-3.5 w-3.5" />
          {form.submitting ? "Gerando..." : "Criar token MCP"}
        </Button>
      </form>
    </Card>
  );
}
