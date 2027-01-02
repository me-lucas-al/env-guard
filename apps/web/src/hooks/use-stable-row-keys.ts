"use client";

import { useCallback, useRef } from "react";

export function useStableRowKeys<T>(items: T[], onChange: (next: T[]) => void) {
  const nextIdRef = useRef(1);
  const idsRef = useRef<string[]>([]);
  const lastItemsRef = useRef<T[] | null>(null);
  const internalUpdateRef = useRef(false);

  const allocateId = () => `row-${nextIdRef.current++}`;

  if (lastItemsRef.current !== items) {
    if (!internalUpdateRef.current || idsRef.current.length !== items.length) {
      idsRef.current = items.map(() => allocateId());
    }
    lastItemsRef.current = items;
    internalUpdateRef.current = false;
  }

  const updateAt = useCallback(
    (index: number, nextItem: T) => {
      internalUpdateRef.current = true;
      onChange(items.map((item, idx) => (idx === index ? nextItem : item)));
    },
    [items, onChange]
  );

  const removeAt = useCallback(
    (index: number) => {
      internalUpdateRef.current = true;
      idsRef.current = idsRef.current.filter((_, idx) => idx !== index);
      onChange(items.filter((_, idx) => idx !== index));
    },
    [items, onChange]
  );

  const appendItem = useCallback(
    (item: T) => {
      internalUpdateRef.current = true;
      idsRef.current = [...idsRef.current, allocateId()];
      onChange([...items, item]);
    },
    [items, onChange]
  );

  return { rowKeys: idsRef.current, updateAt, removeAt, appendItem };
}
