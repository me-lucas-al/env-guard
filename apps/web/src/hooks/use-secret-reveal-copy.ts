"use client";

import { useEffect, useState } from "react";

const AUTO_HIDE_MS = 15_000;
const COPIED_BADGE_MS = 1_500;

export function useSecretRevealCopy(secretValue: string) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!revealed) {
      return;
    }
    const timer = setTimeout(() => setRevealed(false), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPIED_BADGE_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const toggleReveal = () => setRevealed((prev) => !prev);

  const copySecretValue = async () => {
    try {
      await navigator.clipboard.writeText(secretValue);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return { revealed, copied, toggleReveal, copySecretValue };
}
