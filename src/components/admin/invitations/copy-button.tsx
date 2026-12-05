"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.invitations;

/** Copies `value` to the clipboard and confirms inline (announced politely). */
export function CopyButton({
  value,
  label = t.copyLink,
  ...props
}: { value: string; label?: string } & Omit<
  ComponentProps<typeof Button>,
  "onClick" | "value"
>) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const id = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(id);
  }, [state]);

  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setState("copied");
        } catch {
          setState("failed");
        }
      }}
    >
      {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">
        {state === "copied"
          ? t.copied
          : state === "failed"
            ? t.copyFailed
            : label}
      </span>
    </Button>
  );
}

/** Clipboard write for menu items (no visible state of their own). */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
