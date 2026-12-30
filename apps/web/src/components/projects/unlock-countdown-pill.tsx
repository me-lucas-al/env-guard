"use client";

import { Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface UnlockCountdownPillProps {
  expiresAt: string | null;
  onLockNow: () => void;
  onExpired: () => void;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function UnlockCountdownPill({ expiresAt, onLockNow, onExpired }: UnlockCountdownPillProps) {
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (!expiresAt) {
      return;
    }
    const target = new Date(expiresAt).getTime();
    let expiredFired = false;
    const interval = setInterval(() => {
      const diff = target - Date.now();
      setRemainingMs(diff);
      if (diff <= 0 && !expiredFired) {
        expiredFired = true;
        clearInterval(interval);
        onExpired();
      }
    }, 1000);
    setRemainingMs(target - Date.now());
    return () => clearInterval(interval);
  }, [expiresAt, onExpired]);

  if (!expiresAt) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 rounded-full border border-[var(--status-verified)]/35 bg-[var(--status-verified)]/12 px-3 py-1">
      <ShieldCheck className="h-3.5 w-3.5 text-[var(--notice-success-text)]" />
      <span className="font-mono text-xs font-medium text-[var(--notice-success-text)]">
        Desbloqueado · {formatRemaining(remainingMs)}
      </span>
      <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={onLockNow}>
        <Lock className="h-3 w-3" />
        Bloquear agora
      </Button>
    </div>
  );
}
