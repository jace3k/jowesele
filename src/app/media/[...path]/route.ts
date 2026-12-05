/**
 * GET /media/[...path] — serves derived images (display/, thumbs/) from UPLOADS_DIR.
 *
 * TODO(photos):
 *  - require valid guest session (incl. table kind if gallery public) or admin session
 *  - only "display" and "thumbs" prefixes (originals are admin-only via ZIP download)
 *  - resolveUploadPath() to block traversal; stream file; photo must be status=ready
 *  - Cache-Control: private, max-age=31536000, immutable (file names are UUIDs)
 */
export async function GET() {
  return new Response("Not implemented", { status: 501 });
}
