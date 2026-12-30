"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import type { EnvironmentType, ProjectSummaryDto } from "@/types/api";

export function useCreateTokenForm(
  projects: ProjectSummaryDto[],
  onTokenCreated: (plainToken: string) => void
) {
  const [name, setName] = useState("");
  const [projectSlug, setProjectSlug] = useState(projects[0]?.slug ?? "");
  const [envs, setEnvs] = useState<EnvironmentType[]>(["development"]);
  const [allowWrite, setAllowWrite] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selected = projects.find((project) => project.slug === projectSlug) ?? projects[0];
  const allowedEnvs = selected?.allowedEnvironments ?? ["development"];
  const canGrantWrite = selected?.role !== "VIEWER";

  const selectProject = (nextSlug: string) => {
    setProjectSlug(nextSlug);
    const nextProject = projects.find((project) => project.slug === nextSlug);
    if (!nextProject) return;
    setEnvs((curr) => {
      const kept = curr.filter((env) => nextProject.allowedEnvironments.includes(env));
      return kept.length > 0 ? kept : nextProject.allowedEnvironments.slice(0, 1);
    });
    if (nextProject.role === "VIEWER") setAllowWrite(false);
  };

  const toggleEnv = (env: EnvironmentType) =>
    setEnvs((curr) => (curr.includes(env) ? curr.filter((item) => item !== env) : [...curr, env]));

  const issueToken = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    const validEnvs = envs.filter((env) => allowedEnvs.includes(env));
    if (validEnvs.length === 0) {
      setErrorMessage("Selecione pelo menos um ambiente.");
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const scopes = canGrantWrite && allowWrite ? ["read", "write"] : ["read"];
      const res = await apiRequest<{ plainToken: string }>("/api/tokens", {
        method: "POST",
        body: JSON.stringify({
          projectSlug: selected.slug,
          name,
          allowedEnvironments: validEnvs,
          scopes,
          expiresInDays,
          password: password.trim() || undefined
        })
      });
      setName("");
      setPassword("");
      onTokenCreated(res.plainToken);
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao criar o token MCP"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    name,
    setName,
    selected,
    allowedEnvs,
    envs,
    allowWrite,
    setAllowWrite,
    expiresInDays,
    setExpiresInDays,
    password,
    setPassword,
    canGrantWrite,
    errorMessage,
    submitting,
    selectProject,
    toggleEnv,
    issueToken
  };
}
