import { redirect } from "next/navigation";
import { GuestPage } from "@/components/guest/guest-page";
import { GuestGallery } from "@/components/photos/guest-gallery";
import { GuestUploader } from "@/components/photos/guest-uploader";
import { pl } from "@/content/pl";
import { env } from "@/lib/env";
import { getGalleryPage } from "@/lib/photos/queries";
import {
  canUpload,
  galleryScope,
  getPhotoSettings,
  getPhotoViewer,
} from "@/lib/photos/viewer";

const t = pl.photos;

export const metadata = { title: pl.nav.photos };

/**
 * Upload card on top (when uploads are on), gallery below. Who sees which
 * photos: see galleryScope() in lib/photos/viewer.ts.
 */
export default async function Page() {
  const viewer = await getPhotoViewer();
  if (!viewer) redirect("/");

  const settings = await getPhotoSettings();
  const scope = galleryScope(viewer, settings);
  const upload = canUpload(viewer, settings);
  const page = await getGalleryPage(viewer, scope, null);

  return (
    <GuestPage title={t.title} lead={upload ? t.lead : undefined}>
      {upload ? (
        <GuestUploader
          maxMb={env.MAX_UPLOAD_MB}
          askCaption={viewer.kind === "table"}
        />
      ) : (
        <p className="text-lg text-dwor-ink/80">{t.uploadDisabled}</p>
      )}

      {scope === "none" ? (
        <p className="text-lg text-dwor-ink/80">{t.galleryPrivateTable}</p>
      ) : (
        <>
          {scope === "own" && (
            <p className="text-lg text-dwor-ink/80">{t.galleryPrivate}</p>
          )}
          <GuestGallery
            initial={page}
            emptyText={scope === "own" ? t.emptyOwn : t.empty}
          />
        </>
      )}
    </GuestPage>
  );
}
