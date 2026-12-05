import { pl } from "@/content/pl";

export const metadata = { title: pl.pwa.offlineTitle };

/** Precached by public/sw.js and served when navigation fails offline. */
export default function OfflinePage() {
  return (
    <main className="mx-auto max-w-md flex-1 space-y-3 p-6 pt-16 text-center">
      <h1 className="text-2xl font-semibold">{pl.pwa.offlineTitle}</h1>
      <p>{pl.pwa.offlineBody}</p>
    </main>
  );
}
