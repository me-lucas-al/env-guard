"use client";

import { useCallback, useState } from "react";
import { requestProjectLock, requestProjectUnlock } from "@/shared/http/project-vault-api";

export function useVaultUnlockState(slug: string, onLockedReset: () => void) {
  const [unlocked, setUnlocked] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const syncUnlockStatus = useCallback((isUnlocked: boolean, nextExpiresAt: string | null) => {
    setUnlocked(isUnlocked);
    setExpiresAt(nextExpiresAt);
  }, []);

  const unlockVault = useCallback(
    async (password: string) => {
      const res = await requestProjectUnlock(slug, password);
      setUnlocked(res.unlocked);
      setExpiresAt(res.expiresAt);
    },
    [slug]
  );

  const lockVault = useCallback(async () => {
    await requestProjectLock(slug).catch(() => {});
    setUnlocked(false);
    setExpiresAt(null);
    onLockedReset();
  }, [slug, onLockedReset]);

  return { unlocked, expiresAt, setExpiresAt, syncUnlockStatus, unlockVault, lockVault };
}
