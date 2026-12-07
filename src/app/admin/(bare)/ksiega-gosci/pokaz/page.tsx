import { GuestbookWallShow } from "@/components/guestbook/wall-show";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { getGuestbookSettings } from "@/lib/guestbook/access";
import { getApprovedEntries } from "@/lib/guestbook/queries";

export const metadata = { title: pl.admin.guestbook.wall };

/**
 * Full-screen wall for the venue screen/projector: cycles through approved
 * entries and picks up new ones by refreshing itself. Runs on a logged-in
 * admin laptop; guests only see the screen.
 */
export default async function Page() {
  await requireAdmin();
  const [entries, s] = await Promise.all([
    getApprovedEntries("newest", 200),
    getGuestbookSettings(),
  ]);
  return (
    <GuestbookWallShow
      entries={entries.map((e) => ({
        id: e.id,
        authorName: e.authorName,
        message: e.message,
        signature: e.signature,
        prompt: e.prompt,
      }))}
      showQr={s.enabled && s.tableWriting}
    />
  );
}
