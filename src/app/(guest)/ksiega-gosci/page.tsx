import { redirect } from "next/navigation";
import { GuestPage } from "@/components/guest/guest-page";
import { GuestbookForm } from "@/components/guestbook/guestbook-form";
import { GuestbookWall } from "@/components/guestbook/guestbook-wall";
import { OwnEntries } from "@/components/guestbook/own-entries";
import { pl } from "@/content/pl";
import { formatIsoDay } from "@/lib/dates";
import {
  canSeeWall,
  canWrite,
  capsuleOpensOn,
  getGuestbookSettings,
} from "@/lib/guestbook/access";
import { getOwnEntries, getWallPage } from "@/lib/guestbook/queries";
import { getPhotoViewer } from "@/lib/photos/viewer";
import { MAX_ENTRIES_PER_INVITATION } from "@/lib/validation/guestbook";

const t = pl.guestbook;

export const metadata = { title: pl.nav.guestbook };

/**
 * Form on top, the household's own entries (with status) below it, then the
 * wall of approved entries. Who may write/see what: lib/guestbook/access.ts.
 */
export default async function Page() {
  const viewer = await getPhotoViewer();
  if (!viewer) redirect("/");

  const s = await getGuestbookSettings();
  if (!s.enabled && viewer.kind !== "admin") {
    return (
      <GuestPage title={t.title}>
        <p className="text-lg text-dwor-ink/80">{t.disabled}</p>
      </GuestPage>
    );
  }

  const write = canWrite(viewer, s);
  const wall = canSeeWall(viewer, s);
  const [own, wallPage] = await Promise.all([
    viewer.kind === "invitation" ? getOwnEntries(viewer.invitationId) : [],
    wall ? getWallPage(viewer, 1) : null,
  ]);
  const atLimit = own.length >= MAX_ENTRIES_PER_INVITATION;
  const defaultName =
    viewer.kind === "invitation"
      ? viewer.displayName
      : viewer.kind === "admin"
        ? viewer.name
        : "";

  return (
    <GuestPage title={t.title} lead={t.lead}>
      {!write ? (
        <p className="text-lg text-dwor-ink/80">{t.tableDisabled}</p>
      ) : atLimit ? (
        <p className="text-lg text-dwor-ink/80">
          {t.limitReached(MAX_ENTRIES_PER_INVITATION)}
        </p>
      ) : (
        <GuestbookForm
          defaultName={defaultName}
          capsuleDate={formatIsoDay(capsuleOpensOn(s.weddingDate))}
        />
      )}

      <OwnEntries entries={own} />

      <section className="space-y-4" aria-labelledby="wall-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="wall-title" className="font-display text-3xl font-semibold">
            {t.wallTitle}
          </h2>
          {wallPage && wallPage.total > 0 && (
            <p className="text-base text-dwor-ink/70">
              {t.wallCount(wallPage.total)}
            </p>
          )}
        </div>
        {wallPage ? (
          <GuestbookWall
            initial={wallPage}
            canHeart={viewer.kind === "invitation"}
          />
        ) : (
          <p className="text-lg text-dwor-ink/80">{t.wallPrivate}</p>
        )}
      </section>
    </GuestPage>
  );
}
