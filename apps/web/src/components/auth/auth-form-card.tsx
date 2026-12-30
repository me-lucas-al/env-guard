"use client";

import { KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useAuthForm } from "@/hooks/use-auth-form";

interface AuthFormCardProps {
  mode: "login" | "register";
}

export function AuthFormCard({ mode }: AuthFormCardProps) {
  const form = useAuthForm(mode);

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
              {form.isRegister
                ? "Crie sua conta no cofre criptografado"
                : "Entre para acessar seu cofre"}
            </p>
          </div>
        </div>
        <form onSubmit={form.submitCredentials} className="space-y-4">
          {form.isRegister && (
            <FormField label="Nome completo">
              <Input
                value={form.name}
                autoComplete="name"
                onChange={(e) => form.setName(e.target.value)}
                required
              />
            </FormField>
          )}
          <FormField label="E-mail">
            <Input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => form.setEmail(e.target.value)}
              required
            />
          </FormField>
          <FormField label="Senha">
            <Input
              type="password"
              autoComplete={form.isRegister ? "new-password" : "current-password"}
              value={form.password}
              onChange={(e) => form.setPassword(e.target.value)}
              minLength={form.isRegister ? 8 : 1}
              required
            />
          </FormField>
          {form.errorMessage && (
            <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
              {form.errorMessage}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={form.submitting}>
            <ShieldCheck className="h-4 w-4" />
            {form.submitting ? "Verificando..." : form.isRegister ? "Criar conta" : "Entrar"}
          </Button>
        </form>
        <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
          {form.isRegister ? "Já possui uma conta?" : "Primeira vez aqui?"}{" "}
          <Link
            href={form.isRegister ? "/login" : "/register"}
            className="font-medium text-[var(--accent-primary)] hover:underline"
          >
            {form.isRegister ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </Card>
    </div>
  );
}
