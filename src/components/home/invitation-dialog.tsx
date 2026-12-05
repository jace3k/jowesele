"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { openInvitation } from "@/app/(guest)/actions";
import { pl } from "@/content/pl";

const pill =
  "inline-flex min-h-12 items-center justify-center rounded-full px-7 text-base font-semibold shadow-lg transition-colors focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dwor-ink focus-visible:outline-none sm:text-lg";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 w-full rounded-full bg-dwor-ink px-6 text-base font-semibold text-white transition-colors hover:bg-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/50 focus-visible:outline-none disabled:opacity-70"
    >
      {pending ? pl.common.loading : pl.home.enterCodeSubmit}
    </button>
  );
}

/**
 * Hero call to action. With a valid invitation session it links straight to
 * the invitation page; otherwise it opens a dialog for the printed code.
 * `initialError` (from a failed QR link, ?kod=…) opens the dialog with the
 * message already shown.
 */
export function InvitationDialog({
  hasSession,
  initialError,
}: {
  hasSession: boolean;
  initialError: "invalid" | "limited" | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState(
    openInvitation,
    initialError ? { error: initialError } : null,
  );

  useEffect(() => {
    if (initialError) ref.current?.showModal();
  }, [initialError]);

  if (hasSession) {
    return (
      <Link href="/zaproszenie" className={`${pill} bg-white text-dwor-ink`}>
        {pl.home.yourInvitation}
      </Link>
    );
  }

  const error =
    state?.error === "limited"
      ? pl.invitation.tooManyAttempts
      : state?.error === "invalid"
        ? pl.home.codeInvalid
        : null;

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`${pill} bg-white text-dwor-ink hover:bg-dwor-cream`}
      >
        {pl.home.openInvitation}
      </button>

      <dialog
        ref={ref}
        aria-labelledby="code-dialog-title"
        // A click on the backdrop lands on the <dialog> itself.
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="code-dialog m-auto w-[min(28rem,calc(100%-2rem))] rounded-3xl bg-white p-0 text-left text-dwor-ink shadow-2xl [text-shadow:none]"
      >
        <form action={action} className="flex flex-col gap-3 p-6 sm:p-8">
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

          <label htmlFor="code" className="mt-2 text-base font-medium">
            {pl.home.enterCodeLabel}
          </label>
          <input
            id="code"
            name="code"
            required
            autoFocus
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "code-error" : "code-hint"}
            className="h-12 rounded-xl border border-dwor-ink/30 bg-white px-4 font-mono text-lg tracking-wide focus-visible:border-dwor-moss focus-visible:ring-2 focus-visible:ring-dwor-moss/30 focus-visible:outline-none aria-invalid:border-[#b42318]"
          />
          {error ? (
            <p id="code-error" role="alert" className="text-sm text-[#b42318]">
              {error}
            </p>
          ) : (
            <p id="code-hint" className="text-sm text-dwor-ink/75">
              {pl.home.codeHint}
            </p>
          )}
          <div className="mt-2">
            <SubmitButton />
          </div>
        </form>
      </dialog>
    </>
  );
}
