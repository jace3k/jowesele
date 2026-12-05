import Link from "next/link";
import { openInvitation } from "@/app/(guest)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pl } from "@/content/pl";

const primary =
  "min-h-12 w-full rounded-full bg-dwor-ink px-6 text-base font-medium text-white hover:bg-dwor-moss focus-visible:ring-dwor-moss/50";

const heading =
  "font-display text-4xl font-medium text-balance text-dwor-ink italic sm:text-5xl";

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
        <p className="mt-3 text-dwor-ink/80">{pl.home.guestLead}</p>
        <div className="mt-8 flex flex-col gap-3">
          <Button asChild className={primary}>
            <Link href="/rsvp">{pl.nav.rsvp}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-12 w-full rounded-full border-dwor-ink/30 bg-white text-base text-dwor-ink hover:bg-dwor-ink/5 hover:text-dwor-ink"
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
        <Label htmlFor="code" className="text-base text-dwor-ink">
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
          className="h-12 rounded-xl border-dwor-ink/30 bg-white px-4 font-mono text-lg tracking-wide text-dwor-ink focus-visible:border-dwor-moss focus-visible:ring-dwor-moss/30 md:text-lg"
        />
        {codeError ? (
          <p id="code-error" role="alert" className="text-sm text-[#b42318]">
            {pl.home.codeInvalid}
          </p>
        ) : (
          <p id="code-hint" className="text-sm text-dwor-ink/75">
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
