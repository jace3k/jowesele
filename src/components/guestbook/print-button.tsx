"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-dwor-moss px-5 font-semibold text-dwor-cream hover:bg-dwor-night focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Printer aria-hidden className="size-5" />
      {label}
    </button>
  );
}
