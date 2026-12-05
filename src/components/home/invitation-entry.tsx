import Link from "next/link";
import { openInvitation } from "@/app/(guest)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pl } from "@/content/pl";

const primary =
  "min-h-12 w-full rounded-full bg-dwor-gold px-6 text-base font-medium text-dwor-night hover:bg-dwor-gold-soft focus-visible:ring-dwor-cream/60";

const heading =
  "font-display text-4xl font-medium text-balance text-dwor-cream italic sm:text-5xl";

/** Below the hero: code entry for visitors, quick links for invited guests. */
export function InvitationEntry({
  hasSession,
  codeError,
}: {
  hasSession: boolean;
  codeError: boolean;
}) {
  if (hasSession) {
    return (
      <section
        id="zaproszenie"
        className="mx-auto w-full max-w-md scroll-mt-8 px-6 pt-10 pb-16 text-center"
      >
        <h2 className={heading}>{pl.home.guestTitle}</h2>
        <p className="mt-3 text-dwor-cream/75">{pl.home.guestLead}</p>
        <div className="mt-8 flex flex-col gap-3">
          <Button asChild className={primary}>
            <Link href="/rsvp">{pl.nav.rsvp}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-12 w-full rounded-full border-dwor-gold/40 bg-transparent text-base text-dwor-cream hover:bg-dwor-cream/10 hover:text-dwor-cream"
          >
            <Link href="/plan">{pl.nav.plan}</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="zaproszenie"
      className="mx-auto w-full max-w-md scroll-mt-8 px-6 pt-10 pb-16 text-center"
    >
      <h2 className={heading}>{pl.home.hasInvitation}</h2>
      <form
        action={openInvitation}
        className="mt-8 flex flex-col gap-3 text-left"
      >
        <Label htmlFor="code" className="text-base text-dwor-cream/90">
          {pl.home.enterCodeLabel}
        </Label>
        <Input
          id="code"
          name="code"
          required
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={codeError || undefined}
          aria-describedby={codeError ? "code-error" : "code-hint"}
          className="h-12 rounded-xl border-dwor-cream/25 bg-dwor-cream/5 px-4 font-mono text-lg tracking-wide text-dwor-cream focus-visible:border-dwor-gold focus-visible:ring-dwor-gold/40 md:text-lg"
        />
        {codeError ? (
          <p id="code-error" role="alert" className="text-sm text-[#ffb4a8]">
            {pl.home.codeInvalid}
          </p>
        ) : (
          <p id="code-hint" className="text-sm text-dwor-cream/65">
            {pl.home.codeHint}
          </p>
        )}
        <Button type="submit" className={`mt-2 ${primary}`}>
          {pl.home.enterCodeSubmit}
        </Button>
      </form>
    </section>
  );
}
