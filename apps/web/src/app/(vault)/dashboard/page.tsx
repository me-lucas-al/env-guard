"use client";

import { FolderLock, Lock } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CreateProjectForm } from "@/components/projects/create-project-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { VaultShell } from "@/components/vault/vault-shell";
import { useSessionUser } from "@/hooks/use-session-user";
import { apiRequest } from "@/shared/http/api-client";
import type { ProjectSummaryDto } from "@/types/api";

export default function DashboardPage() {
  const { user, loading } = useSessionUser();
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);

  const loadProjects = useCallback(async () => {
    const res = await apiRequest<{ projects: ProjectSummaryDto[] }>("/api/projects");
    setProjects(res.projects);
  }, []);

  useEffect(() => {
    if (user) {
      loadProjects().catch(() => {});
    }
  }, [user, loadProjects]);

  if (loading || !user) {
    return null;
  }

  return (
    <VaultShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Project Vaults</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Every project vault is encrypted with HKDF-SHA256 + AES-256-GCM and requires Argon2id
            password confirmation to open.
          </p>
        </div>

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
                        {env}
                      </Badge>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)]">
                    <Lock className="h-3 w-3" />
                    {project.envFileCount} files
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {projects.length === 0 && (
          <Card className="p-10 text-center text-sm text-[var(--text-secondary)]">
            No project vaults yet. Create your first project above to organize `.env` files by
            environment and folder path.
          </Card>
        )}
      </div>
    </VaultShell>
  );
}
