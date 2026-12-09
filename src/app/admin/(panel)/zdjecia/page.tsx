import { Info } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminUploader } from "@/components/admin/photos/admin-uploader";
import { PhotoFilters } from "@/components/admin/photos/photo-filters";
import { PhotoGrid } from "@/components/admin/photos/photo-grid";
import { PhotoStats } from "@/components/admin/photos/photo-stats";
import { TableQrCard } from "@/components/admin/photos/table-qr-card";
import { ZipMenu } from "@/components/admin/photos/zip-menu";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getAdminPhotos } from "@/lib/photos/queries";
import { freeUploadBytes } from "@/lib/photos/upload-guard";
import { tableQrUrl } from "@/lib/qr";
import {
  ADMIN_PHOTO_FILTERS,
  type AdminPhotoFilter,
} from "@/lib/validation/photos";

const t = pl.admin.photos;

export const metadata = { title: pl.admin.nav.photos };

export default async function Page({
  searchParams,
}: PageProps<"/admin/zdjecia">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: AdminPhotoFilter = ADMIN_PHOTO_FILTERS.includes(
    sp.status as AdminPhotoFilter,
  )
    ? (sp.status as AdminPhotoFilter)
    : "visible";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [{ photos, stats, pages }, settings, freeBytes] = await Promise.all([
    getAdminPhotos(filter, page),
    db.query.settings.findFirst({
      columns: {
        photoUploadEnabled: true,
        galleryPublicToGuests: true,
        tableQrToken: true,
      },
    }),
    freeUploadBytes(),
  ]);
  const total = stats.ready + stats.hidden + stats.processing + stats.failed;
  const notes = [
    !settings?.photoUploadEnabled && t.settingsOff.upload,
    !settings?.galleryPublicToGuests && t.settingsOff.gallery,
  ].filter(Boolean);

  return (
    <AdminPage
      title={pl.admin.nav.photos}
      description={t.description}
      actions={
        <>
          <ZipMenu disabled={total === 0} />
          <AdminUploader maxMb={env.MAX_UPLOAD_MB} />
        </>
      }
    >
      {notes.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:gap-3 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <Info aria-hidden className="hidden size-5 shrink-0 sm:block" />
          <div className="flex-1 text-sm">
            {notes.map((n) => (
              <p key={String(n)}>{n}</p>
            ))}
          </div>
          <Link
            href="/admin/ustawienia"
            className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 md:min-h-8"
          >
            {t.settingsOff.change}
          </Link>
        </div>
      )}

      <PhotoStats
        stats={stats}
        freeBytes={freeBytes}
        lowDiskBytes={env.PHOTO_MIN_FREE_DISK_MB * 1024 * 1024 * 2}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-2">
          <PhotoFilters active={filter} stats={stats} />
          <PhotoGrid
            photos={photos}
            page={page}
            pages={pages}
            pageHref={
              filter === "visible"
                ? "/admin/zdjecia?"
                : `/admin/zdjecia?status=${filter}&`
            }
            emptyText={total === 0 ? t.emptyAll : t.empty}
          />
        </div>
        {settings && (
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <TableQrCard url={tableQrUrl(settings.tableQrToken)} />
          </aside>
        )}
      </div>
    </AdminPage>
  );
}
