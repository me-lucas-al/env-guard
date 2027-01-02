"use client";

import { FolderLock, Lock } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CreateProjectForm } from "@/components/projects/create-project-form";
import { useVaultUser } from "@/components/providers/session-user-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import { formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { ProjectSummaryDto } from "@/types/api";

export default function DashboardPage() {
  const user = useVaultUser();
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setErrorMessage(null);
    try {
      const res = await apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects");
      setProjects(res.projects);
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao carregar os projetos."
      );
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cofres de projetos</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Cada cofre de projeto é criptografado com HKDF-SHA256 + AES-256-GCM e exige confirmação de
          senha Argon2id para abrir.
        </p>
      </div>

      {errorMessage && (
        <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
          {errorMessage}
        </p>
      )}

      {user.globalRole !== "VIEWER" && <CreateProjectForm onProjectCreated={loadProjects} />}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <Link key={project.id} href={`/projects/${project.slug}`}>
            <Card className="h-full p-5 transition-colors hover:border-[var(--accent-primary)]/60">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderLock className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h3 className="font-semibold tracking-tight">{project.name}</h3>
                </div>
                <Badge variant="amber">{project.role}</Badge>
              </div>
              <p className="mb-3 font-mono text-xs text-[var(--text-muted)]">{project.slug}</p>
              {project.description && (
                <p className="mb-4 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {project.description}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <div className="flex flex-wrap gap-1">
                  {project.allowedEnvironments.map((env) => (
                    <Badge key={env} variant={env}>
                      {formatEnvironmentLabel(env)}
                    </Badge>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                  <Lock className="h-3 w-3" />
                  {project.envFileCount === 1 ? "1 arquivo" : `${project.envFileCount} arquivos`}
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {!errorMessage && loaded && projects.length === 0 && (
        <Card className="p-10 text-center text-sm text-[var(--text-secondary)]">
          Nenhum cofre de projeto ainda. Crie seu primeiro projeto acima para organizar arquivos{" "}
          <code className="font-mono">.env</code> por ambiente e pasta.
        </Card>
      )}
    </div>
  );
}
