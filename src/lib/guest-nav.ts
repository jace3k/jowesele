import "server-only";
import { eq } from "drizzle-orm";
import { guestLinks, type GuestHref } from "@/components/guest/guest-links";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getPhotoViewer } from "@/lib/photos/viewer";

/**
 * Menu hrefs the current viewer can use. Admins previewing the site see
 * everything; guests don't see switched-off features, seating before it is
 * published, or the RSVP card without an invitation (table QR). Hiding a link
 * is UX only: each page still checks access itself.
 */
export async function visibleGuestLinks(): Promise<GuestHref[]> {
  const viewer = await getPhotoViewer();
  if (viewer?.kind === "admin") return guestLinks.map(([href]) => href);

  const row = await db.query.settings.findFirst({
    columns: {
      seatingVisible: true,
      photoUploadEnabled: true,
      galleryPublicToGuests: true,
      guestbookEnabled: true,
      musicEnabled: true,
    },
    where: eq(settings.id, 1),
  });
  const hidden = new Set<GuestHref>();
  if (viewer?.kind !== "invitation") hidden.add("/zaproszenie");
  if (!row?.seatingVisible) hidden.add("/stol");
  // Nothing to upload and nobody else's photos to see.
  if (!row?.photoUploadEnabled && !row?.galleryPublicToGuests) {
    hidden.add("/zdjecia");
  }
  if (!row?.guestbookEnabled) hidden.add("/ksiega-gosci");
  if (!row?.musicEnabled) hidden.add("/muzyka");

  return guestLinks.map(([href]) => href).filter((href) => !hidden.has(href));
}
