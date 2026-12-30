"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/shared/http/api-client";
import type { GlobalSearchHitDto } from "@/types/api";

export function useGlobalKeySearch(open: boolean, onClose: () => void) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<GlobalSearchHitDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ hits: GlobalSearchHitDto[] }>(
          `/api/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal }
        );
        setHits(res.hits);
      } catch {
        if (!controller.signal.aborted) {
          setHits([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  return { query, setQuery, hits, loading };
}
