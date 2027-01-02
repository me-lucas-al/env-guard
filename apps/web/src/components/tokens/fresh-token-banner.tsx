"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface FreshTokenBannerProps {
  token: string;
}

export function FreshTokenBanner({ token }: FreshTokenBannerProps) {
  const [copied, setCopied] = useState(false);

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      return;
    }
  };

  return (
    <Card className="border-[var(--badge-amber-border)] bg-[var(--badge-amber-bg)] p-4">
      <p className="mb-2 text-xs font-semibold text-[var(--badge-amber-text)]">
        Copie este token agora — ele não será exibido novamente:
      </p>
      <div className="flex items-center gap-2">
        <code className="flex-1 overflow-x-auto rounded border bg-[var(--bg-subtle)] p-2 font-mono text-xs">
          {token}
        </code>
        <Button size="sm" variant="outline" onClick={copyToken}>
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
    </Card>
  );
}
