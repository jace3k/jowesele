"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { openInvitation } from "@/app/(guest)/actions";
import { pl } from "@/content/pl";

const pill =
  "hm-cta group relative inline-flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-full bg-linear-to-b from-dwor-gold-soft to-dwor-gold px-8 text-base font-semibold tracking-wide text-dwor-night shadow-lg ring-1 ring-white/60 transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.03] active:scale-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dwor-ink focus-visible:outline-none sm:text-lg";

/** Logged-out variant: cream/moss so it reads differently from the gold CTA. */
const pillGuest = pill
  .replace("from-dwor-gold-soft to-dwor-gold", "from-white to-dwor-cream")
  .replace("text-dwor-night", "text-dwor-moss");

/** Small envelope that opens its flap on hover. */
function Envelope() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path
        d="M3.5 7.5 12 13.5l8.5-6"
        className="origin-[12px_7px] transition-transform duration-300 group-hover:-scale-y-100"
      />
    </svg>
  );
}

const CODE_LENGTH = 6;

const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * Six single-character boxes. Input is uppercased and stripped to letters and
 * digits; typing, pasting (code or full link) and autofill all spread across
 * the boxes. A complete code is submitted straight away.
 */
function CodeBoxes({
  disabled,
  invalid,
  describedBy,
  onComplete,
  resetKey,
}: {
  disabled: boolean;
  invalid: boolean;
  describedBy: string;
  onComplete: (code: string) => void;
  resetKey: unknown;
}) {
  const [chars, setChars] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  // A rejected code clears the boxes so the guest can simply retype.
  const [seenReset, setSeenReset] = useState(resetKey);
  if (seenReset !== resetKey) {
    setSeenReset(resetKey);
    if (resetKey) setChars(Array(CODE_LENGTH).fill(""));
  }
  const groupRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!resetKey) return;
    refs.current[0]?.focus();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      groupRef.current?.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-8px)" },
          { transform: "translateX(7px)" },
          { transform: "translateX(-5px)" },
          { transform: "translateX(3px)" },
          { transform: "translateX(0)" },
        ],
        { duration: 400, easing: "ease-out" },
      );
    }
  }, [resetKey]);

  function fill(from: number, raw: string) {
    const typed = clean(raw).slice(0, CODE_LENGTH - from);
    if (!typed) return;
    const next = [...chars];
    [...typed].forEach((c, i) => (next[from + i] = c));
    setChars(next);
    const last = from + typed.length;
    if (next.every(Boolean)) {
      refs.current[CODE_LENGTH - 1]?.blur();
      onComplete(next.join(""));
    } else {
      refs.current[Math.min(last, CODE_LENGTH - 1)]?.focus();
    }
  }

  function onKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !chars[i] && i > 0) {
      e.preventDefault();
      setChars(chars.map((c, j) => (j === i - 1 ? "" : c)));
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < CODE_LENGTH - 1) {
      e.preventDefault();
      refs.current[i + 1]?.focus();
    }
  }

  return (
    <div
      ref={groupRef}
      className="flex gap-2"
      role="group"
      aria-label={pl.home.enterCodeLabel}
    >
      {chars.map((c, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={c}
          disabled={disabled}
          data-filled={c && !disabled ? "" : undefined}
          style={disabled ? { animationDelay: `${i * 90}ms` } : undefined}
          autoFocus={i === 0}
          inputMode="text"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-label={`${pl.home.codeChar} ${i + 1} / ${CODE_LENGTH}`}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text");
            fill(i, text.match(/\/g\/([^/?#\s]+)/)?.[1] ?? text);
          }}
          onChange={(e) => {
            const v = clean(e.target.value);
            if (!v) {
              setChars(chars.map((x, j) => (j === i ? "" : x)));
            } else {
              fill(i, v);
            }
          }}
          className="h-14 min-w-0 flex-1 rounded-xl border border-dwor-ink/30 bg-white text-center font-mono text-2xl font-semibold uppercase transition-[border-color,background-color,box-shadow,transform] duration-200 focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none disabled:animate-[code-wave_0.9s_ease-in-out_infinite] disabled:border-dwor-ink/15 disabled:bg-dwor-ink/5 disabled:text-dwor-ink/45 aria-invalid:border-[#b42318] data-filled:scale-105 data-filled:border-dwor-moss data-filled:bg-dwor-cream data-filled:shadow-sm"
        />
      ))}
    </div>
  );
}

/**
 * Hero call to action. With a valid invitation session it links straight to
 * the invitation page; otherwise it opens a dialog for the printed code.
 * `initialError` (from a failed QR link, ?kod=…) opens the dialog with the
 * message already shown; `autoOpen` (after leaving an invitation) opens it
 * empty.
 */
export function InvitationDialog({
  hasSession,
  autoOpen = false,
  initialError,
}: {
  hasSession: boolean;
  autoOpen?: boolean;
  initialError: "invalid" | "limited" | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(
    openInvitation,
    initialError ? { error: initialError } : null,
  );

  // The error of a previous attempt is hidden when the dialog is reopened.
  const [hiddenState, setHiddenState] = useState<typeof state>(null);

  useEffect(() => {
    if (initialError) ref.current?.showModal();
  }, [initialError]);

  useEffect(() => {
    if (!autoOpen || hasSession) return;
    ref.current?.showModal();
    // Drop ?kod=nowe so a refresh does not reopen the dialog.
    window.history.replaceState(null, "", window.location.pathname);
  }, [autoOpen, hasSession]);

  if (hasSession) {
    return (
      <Link href="/zaproszenie" className={pill}>
        <Envelope />
        {pl.home.yourInvitation}
      </Link>
    );
  }

  const error =
    hiddenState === state
      ? null
      : state?.error === "limited"
        ? pl.invitation.tooManyAttempts
        : state?.error === "invalid"
          ? pl.home.codeInvalid
          : null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setHiddenState(state);
          ref.current?.showModal();
        }}
        className={pillGuest}
      >
        <Envelope />
        {pl.home.openInvitation}
      </button>

      <dialog
        ref={ref}
        aria-labelledby="code-dialog-title"
        // A click on the backdrop lands on the <dialog> itself.
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="code-dialog m-auto w-[min(28rem,calc(100%-2rem))] rounded-3xl bg-white p-0 text-left text-dwor-ink shadow-2xl [text-shadow:none]"
      >
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-3 p-6 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <h2
              id="code-dialog-title"
              className="font-display text-3xl font-semibold italic"
            >
              {pl.home.codeDialogTitle}
            </h2>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label={pl.common.close}
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-2xl text-dwor-ink/70 hover:bg-dwor-ink/5 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-moss/50 focus-visible:outline-none"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <p className="text-base text-dwor-ink/80">{pl.home.codeDialogLead}</p>

          <p className="mt-2 text-base font-medium">{pl.home.enterCodeLabel}</p>
          <CodeBoxes
            disabled={pending}
            invalid={!!error && !pending}
            describedBy="code-error"
            resetKey={state}
            onComplete={(code) => {
              const fd = new FormData();
              fd.set("code", code);
              startTransition(() => action(fd));
            }}
          />
          {error && !pending ? (
            <p
              id="code-error"
              role="alert"
              className="animate-[code-fade_0.3s_ease-out] text-sm text-[#b42318]"
            >
              {error}
            </p>
          ) : null}
        </form>
      </dialog>
    </>
  );
}
