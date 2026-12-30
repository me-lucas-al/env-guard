"use client";

import { KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";

interface AuthFormCardProps {
  mode: "login" | "register";
}

export function AuthFormCard({ mode }: AuthFormCardProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const body = isRegister ? { name, email, password } : { email, password };
      await apiRequest(endpoint, { method: "POST", body: JSON.stringify(body) });
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof ClientApiError ? error.message : "Falha na autenticação");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
      <Card className="w-full max-w-md p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-muted)] text-[var(--accent-primary)]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">ENV GUARD</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {isRegister
                ? "Crie sua conta no cofre criptografado"
                : "Entre para acessar seu cofre"}
            </p>
          </div>
        </div>
        <form onSubmit={submitCredentials} className="space-y-4">
          {isRegister && (
            <FormField label="Nome completo">
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </FormField>
          )}
          <FormField label="E-mail">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </FormField>
          <FormField label="Senha">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={isRegister ? 8 : 1}
              required
            />
          </FormField>
          {errorMessage && (
            <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {errorMessage}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            <ShieldCheck className="h-4 w-4" />
            {submitting ? "Verificando..." : isRegister ? "Criar conta" : "Entrar"}
          </Button>
        </form>
        <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
          {isRegister ? "Já possui uma conta?" : "Primeira vez aqui?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-medium text-[var(--accent-primary)] hover:underline"
          >
            {isRegister ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </Card>
    </div>
  );
}
