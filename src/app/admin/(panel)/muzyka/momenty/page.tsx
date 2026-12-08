import { AdminPage } from "@/components/admin/admin-page";
import { MomentsEditor } from "@/components/admin/music/moments-editor";
import { MusicTabs } from "@/components/admin/music/music-tabs";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { getMoments } from "@/lib/music/queries";

const t = pl.admin.music;

export const metadata = { title: `${t.tabs.moments} · ${pl.admin.nav.music}` };

export default async function Page() {
  await requireAdmin();
  const moments = await getMoments();
  return (
    <AdminPage title={pl.admin.nav.music} description={t.moments.description}>
      <MusicTabs active="moments" />
      <MomentsEditor moments={moments} />
    </AdminPage>
  );
}
