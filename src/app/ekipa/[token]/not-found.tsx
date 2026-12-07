import { pl } from "@/content/pl";

const t = pl.crewPage;

/** Unknown, regenerated or malformed helper link. */
export default function NotFound() {
  return (
    <main className="flex-1 bg-dwor-night text-dwor-cream">
      <div className="mx-auto max-w-md space-y-3 px-4 pt-20 text-center">
        <h1 className="font-display text-3xl font-semibold">
          {t.invalidTitle}
        </h1>
        <p className="text-dwor-cream/80">{t.invalidBody}</p>
      </div>
    </main>
  );
}
