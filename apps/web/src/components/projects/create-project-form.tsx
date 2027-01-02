"use client";

import { Plus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";

interface CreateProjectFormProps {
  onProjectCreated: () => void;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CreateProjectForm({ onProjectCreated }: CreateProjectFormProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateProjectName = (value: string) => {
    setName(value);
    setSlug(toSlug(value));
  };

  const submitProject = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSaving(true);
    try {
      await apiRequest("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name, slug, description })
      });
      setName("");
      setSlug("");
      setDescription("");
      onProjectCreated();
    } catch (error) {
      setErrorMessage(error instanceof ClientApiError ? error.message : "Falha ao criar o projeto");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold">Novo cofre de projeto</h2>
      <form onSubmit={submitProject} className="grid gap-3 md:grid-cols-4">
        <Input
          aria-label="Nome do projeto"
          placeholder="Nome do projeto (ex.: Star API)"
          value={name}
          onChange={(e) => updateProjectName(e.target.value)}
          required
        />
        <Input
          aria-label="Slug do projeto"
          placeholder="slug (ex.: star-api)"
          className="font-mono text-xs"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <Input
          aria-label="Descrição curta do projeto"
          placeholder="Descrição curta"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" disabled={saving}>
          <Plus className="h-4 w-4" />
          {saving ? "Criando..." : "Criar cofre"}
        </Button>
      </form>
      {errorMessage && (
        <p className="mt-2 text-xs font-medium text-[var(--notice-error-text)]">{errorMessage}</p>
      )}
    </Card>
  );
}
