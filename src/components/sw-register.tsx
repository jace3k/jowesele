"use client";

import { useEffect } from "react";

/** Registers public/sw.js in production only (dev caching would hide changes). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
      console.warn("SW registration failed", err);
    });
  }, []);
  return null;
}

// TODO(pwa): dismissible "Dodaj do ekranu głównego" hint (pl.pwa.installHint) for mobile.
