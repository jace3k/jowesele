"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/** App-wide toasts (bundled, no third-party requests). */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      duration={2500}
      toastOptions={{
        classNames: {
          toast:
            "!border !border-border !bg-card !text-card-foreground !text-base md:!text-sm",
        },
      }}
      {...props}
    />
  );
}
