import Link from "next/link";
import { openInvitation } from "@/app/(guest)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pl } from "@/content/pl";

const primary =
  "min-h-12 w-full rounded-xl bg-kobalt px-5 text-base text-white hover:bg-kobalt-deep focus-visible:ring-wyc-saffron/70";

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
      <section className="mx-auto w-full max-w-md px-6 pt-4 pb-16 text-center">
        <h2 className="font-display text-3xl text-kobalt sm:text-4xl">
          {pl.home.guestTitle}
        </h2>
        <p className="mt-3 text-muted-foreground">{pl.home.guestLead}</p>
        <div className="mt-8 flex flex-col gap-3">
          <Button asChild className={primary}>
            <Link href="/rsvp">{pl.nav.rsvp}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-12 w-full rounded-xl border-kobalt/30 text-base text-kobalt"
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
      className="mx-auto w-full max-w-md scroll-mt-8 px-6 pt-4 pb-16 text-center"
    >
      <h2 className="font-display text-3xl text-balance text-kobalt sm:text-4xl">
        {pl.home.hasInvitation}
      </h2>
      <form
        action={openInvitation}
        className="mt-8 flex flex-col gap-3 text-left"
      >
        <Label htmlFor="code" className="text-base">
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
          className="h-12 rounded-xl px-4 font-mono text-lg tracking-wide md:text-lg"
        />
        {codeError ? (
          <p id="code-error" role="alert" className="text-sm text-destructive">
            {pl.home.codeInvalid}
          </p>
        ) : (
          <p id="code-hint" className="text-sm text-muted-foreground">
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
