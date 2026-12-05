import { pl } from "@/content/pl";

/** What guests see until the couple switches the site on in the admin settings. */
export function ComingSoon({ coupleNames }: { coupleNames: string }) {
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center bg-background px-6 py-16 text-center text-dwor-ink">
      <p className="text-sm font-semibold tracking-[0.3em] uppercase sm:text-base">
        {pl.comingSoon.lead}
      </p>
      <h1 className="mt-3 font-display text-[clamp(3rem,13vw,6.5rem)] leading-[0.95] font-semibold text-balance italic">
        {coupleNames}
      </h1>
      <p className="mt-8 max-w-sm text-lg text-balance">{pl.comingSoon.body}</p>
    </main>
  );
}
