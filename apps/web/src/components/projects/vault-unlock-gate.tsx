"use client";

import { KeyRound, Lock } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface VaultUnlockGateProps {
  projectName: string;
  projectSlug: string;
  onUnlock: (password: string) => Promise<void>;
}

export function VaultUnlockGate({ projectName, projectSlug, onUnlock }: VaultUnlockGateProps) {
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submitUnlock = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await onUnlock(password);
      setPassword("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Falha ao desbloquear o projeto");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md p-8 shadow-2xl">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--badge-amber-border)] bg-[var(--accent-muted)] text-[var(--accent-primary)]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">Desbloquear {projectName}</h2>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">{projectSlug}</p>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            Confirme a senha da sua conta (Argon2id) para abrir uma sessão do cofre por 10 minutos.
          </p>
        </div>

        <form onSubmit={submitUnlock} className="space-y-4">
          <Input
            aria-label="Senha da conta"
            type="password"
            autoComplete="current-password"
            placeholder="Digite a senha da sua conta"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
          />
          {errorMessage && (
            <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
              {errorMessage}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            <Lock className="h-4 w-4" />
            {submitting ? "Verificando Argon2id..." : "Desbloquear cofre"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
