"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { pl } from "@/content/pl";

/**
 * Save-on-blur plumbing for admin forms. `commit(value)` runs `save` unless
 * the value is unchanged since the last successful save (by `signature`),
 * runs one save at a time (the latest value wins while one is in flight) and
 * shows a toast after every successful save.
 *
 * `save` returns true when saved; on false/throw nothing is marked saved, so
 * the next blur retries. `signature` must be a stable (module-level) function.
 */
export function useAutoSave<T>(
  initial: T,
  signature: (value: T) => string,
  save: (value: T) => Promise<boolean>,
) {
  const saved = useRef(signature(initial));
  const running = useRef(false);
  const queued = useRef<{ value: T } | null>(null);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  return useCallback(
    async (value: T) => {
      if (running.current) {
        queued.current = { value };
        return;
      }
      running.current = true;
      try {
        let next: { value: T } | null = { value };
        while (next) {
          const current: T = next.value;
          queued.current = null;
          const sig = signature(current);
          if (sig !== saved.current) {
            let ok = false;
            try {
              ok = await saveRef.current(current);
            } catch {
              toast.error(pl.common.errorGeneric);
            }
            if (ok) {
              saved.current = sig;
              toast.success(pl.admin.autosave.saved);
            }
          }
          next = queued.current;
        }
      } finally {
        running.current = false;
      }
    },
    [signature],
  );
}
