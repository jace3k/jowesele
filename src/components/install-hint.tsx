"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { pl } from "@/content/pl";

const DISMISSED_KEY = "wesele-install-hint-dismissed";
/** Let the page settle before the hint fades in. */
const SHOW_DELAY_MS = 4000;

/** Chrome/Edge/Samsung only; not in the DOM lib types. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari home-screen apps.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isPhoneOrTablet() {
  return window.matchMedia("(pointer: coarse) and (max-width: 1024px)").matches;
}

function wasDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

function rememberDismissed() {
  try {
    localStorage.setItem(DISMISSED_KEY, new Date().toISOString());
  } catch {
    // Private mode: the hint just comes back on the next visit.
  }
}

/**
 * Quiet, once-per-device "add to home screen" hint for mobile guests.
 * Where the browser offers an install prompt, tapping the text opens it;
 * elsewhere (iOS Safari) it is just the text.
 */
export function InstallHint() {
  const [visible, setVisible] = useState(false);
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if (isInstalled() || !isPhoneOrTablet() || wasDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      rememberDismissed();
      setVisible(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    rememberDismissed();
    setVisible(false);
  };

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") dismiss();
  };

  const text = <span className="text-pretty">{pl.pwa.installHint}</span>;

  return (
    <aside
      aria-label={pl.pwa.installLabel}
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md animate-in items-center gap-1 rounded-2xl border border-dwor-gold/40 bg-dwor-night/85 py-1 pl-4 text-base leading-snug text-dwor-cream shadow-[0_6px_20px_rgb(3_16_13/0.35)] backdrop-blur-md duration-700 fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
    >
      {prompt ? (
        <button
          type="button"
          onClick={install}
          className="min-h-11 flex-1 py-2 text-left underline decoration-dwor-gold/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-dwor-gold"
        >
          {text}
        </button>
      ) : (
        <p className="flex-1 py-2">{text}</p>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={pl.pwa.dismiss}
        className="grid size-11 shrink-0 place-items-center rounded-full text-dwor-cream/80 transition-colors hover:text-dwor-cream focus-visible:outline-2 focus-visible:outline-dwor-gold"
      >
        <X aria-hidden className="size-5" />
      </button>
    </aside>
  );
}
