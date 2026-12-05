/**
 * GET /w/[tableToken] — shared wedding-day table QR (photo upload without a personal invitation).
 *
 * TODO(photos): compare with settings.table_qr_token using safeEqual(), rate limit,
 * setGuestSession("table", "table", 0), redirect("/zdjecia"). Table sessions may upload,
 * and see the gallery only when settings.gallery_public_to_guests.
 */
export async function GET() {
  return new Response("Not implemented", { status: 501 });
}
