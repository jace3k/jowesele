import { redirect } from "next/navigation";
import { GuestPage } from "@/components/guest/guest-page";
import { MomentsList } from "@/components/music/moments-list";
import { OwnSongs } from "@/components/music/own-songs";
import { SongForm } from "@/components/music/song-form";
import { SongList } from "@/components/music/song-list";
import { pl } from "@/content/pl";
import { formatDateTime } from "@/lib/dates";
import {
  canSeeList,
  canVote,
  getMusicSettings,
  requestBlock,
} from "@/lib/music/access";
import {
  getListPage,
  getMoments,
  getOwnSongs,
  guestMoments,
} from "@/lib/music/queries";
import { getPhotoViewer } from "@/lib/photos/viewer";

const t = pl.music;

export const metadata = { title: pl.nav.music };

/**
 * Key moments, the request form, the household's own wishes, then everyone's
 * requests by votes. Who may do what: lib/music/access.ts.
 */
export default async function Page() {
  const viewer = await getPhotoViewer();
  if (!viewer) redirect("/");

  const s = await getMusicSettings();
  if (!s.enabled && viewer.kind !== "admin") {
    return (
      <GuestPage title={t.title}>
        <p className="text-lg text-dwor-ink/80">{t.disabled}</p>
      </GuestPage>
    );
  }

  const list = canSeeList(viewer, s);
  const [moments, own, listPage] = await Promise.all([
    getMoments(),
    viewer.kind === "invitation" ? getOwnSongs(viewer.invitationId) : [],
    list ? getListPage(viewer, 1, "popular") : null,
  ]);
  const block = requestBlock(viewer, s);
  const left = viewer.kind === "invitation" ? s.limit - own.length : null;
  const deadline = s.deadline ? formatDateTime(s.deadline) : null;

  return (
    <GuestPage title={t.title} lead={t.lead}>
      <MomentsList
        moments={viewer.kind === "admin" ? moments : guestMoments(moments)}
      />

      {block === "deadline" ? (
        <p className="text-lg text-dwor-ink/80">
          {t.deadlinePassed(deadline!)}
        </p>
      ) : left !== null && left <= 0 ? (
        <p className="text-lg text-dwor-ink/80">{t.limitReached(s.limit)}</p>
      ) : (
        <div className="space-y-2">
          {deadline && (
            <p className="text-lg text-dwor-ink/80">
              {t.deadlineInfo(deadline)}
            </p>
          )}
          <SongForm
            askName={viewer.kind === "table"}
            limitNote={left !== null ? t.limitInfo(left) : null}
          />
        </div>
      )}

      <OwnSongs songs={own} />

      <section className="space-y-4" aria-labelledby="songs-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="songs-title" className="font-display text-3xl font-semibold">
            {t.listTitle}
          </h2>
          {listPage && listPage.total > 0 && (
            <p className="text-base text-dwor-ink/70">
              {t.listCount(listPage.total)}
            </p>
          )}
        </div>
        {listPage ? (
          <SongList initial={listPage} canVote={canVote(viewer, s)} />
        ) : (
          <p className="text-lg text-dwor-ink/80">{t.listPrivate}</p>
        )}
      </section>
    </GuestPage>
  );
}
