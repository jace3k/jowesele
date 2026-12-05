/**
 * POST /api/photos — multipart photo upload.
 *
 * TODO(photos):
 *  - require guest session (invitation or table kind) or admin; settings.photo_upload_enabled
 *  - verify Origin header === APP_URL (route handlers get no automatic CSRF check)
 *  - rate limit: consume("photoUpload" | "photoUploadTable", ip/session)
 *  - stream with busboy straight to disk (lib/storage newOriginalRelPath), enforce MAX_UPLOAD_MB
 *  - sniff magic bytes with file-type (jpeg/png/webp/heic/heif only); delete file on mismatch
 *  - insert photos row (status=processing), enqueue("photo.process", { photoId }), return { id }
 */
export async function POST() {
  return Response.json({ error: "not_implemented" }, { status: 501 });
}
