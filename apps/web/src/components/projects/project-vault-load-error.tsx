import Link from "next/link";
import { Card } from "@/components/ui/card";

interface ProjectVaultLoadErrorProps {
  message: string;
}

export function ProjectVaultLoadError({ message }: ProjectVaultLoadErrorProps) {
  return (
    <Card className="mx-auto max-w-md space-y-3 p-6 text-center">
      <p className="text-sm font-medium text-[var(--notice-error-text)]">{message}</p>
      <Link
        href="/dashboard"
        className="inline-block text-xs font-medium text-[var(--accent-primary)] hover:underline"
      >
        Voltar para projetos
      </Link>
    </Card>
  );
}
