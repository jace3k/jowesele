# Photos: guest upload, gallery and admin moderation

Status: approved by delegation (the user asked for a recommended design without questions).

## Intent

Guests are the best photographers at a wedding, and their pictures usually end up
scattered across a dozen phones and chat groups. The app collects them in one
place, without accounts or app installs, the moment they are taken, and the
couple ends up with every original in one download.

Two moments matter:

- **The wedding day.** A guest pulls out a phone, opens the app (personal QR from
  the invitation, or the shared table QR card), taps one big button, picks
  photos, done. Others see them appear in the gallery minutes later.
- **Afterwards.** Guests browse and download what everyone shared; the couple
  moderates, then downloads all originals as a ZIP.

## Goals

- Upload from any phone, including iPhone HEIC, with per-file progress and clear errors.
- A fast, mobile-first gallery with a full-screen viewer (swipe, keyboard, download).
- The couple can hide, restore, delete (individually and in bulk), retry failed
  processing, upload their own photos, and download originals as a ZIP.
- The shared table QR is visible and printable from the photos admin page.

## Non-goals

- Albums, likes, comments, face tagging, video.
- Live push updates (the gallery refreshes after your own uploads; that's enough).
- Pre-moderation queue (see Approaches).
- EXIF capture-time extraction (`taken_at` stays null; sorting is by upload time).

## Anti-goals

- Originals or EXIF/GPS ever reaching another guest.
- Any request to a third party (no CDN, no lightbox library loaded from the web).
- A slow VPS on the wedding day: processing stays in the worker at bounded concurrency.

## Approaches considered

1. **Publish on processing, moderate afterwards (chosen).** A photo becomes
   visible as soon as the worker finishes; the couple hides what they don't want.
   Keeps the wedding-day "it just appeared" feeling; the couple won't moderate
   during their own party. Risk (an embarrassing photo visible for a while) is
   small among invited guests and bounded by the gallery toggle.
2. Pre-moderation: nothing visible until approved. Safer, but kills the live
   feel and creates a backlog the couple has to clear on the wedding night.
3. Upload-only, gallery after the wedding. Expressible with option 1 by
   turning `gallery_public_to_guests` off until later, so it needs no separate mode.

## Behaviour

### Access rules

| Who                          | Upload                    | Sees in gallery                                                                                             |
| ---------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Invitation session           | if `photo_upload_enabled` | all `ready` photos if `gallery_public_to_guests`, else only own; plus own `processing` ones as placeholders |
| Table session (`/w/[token]`) | if `photo_upload_enabled` | all `ready` photos if `gallery_public_to_guests`, else nothing                                              |
| Admin                        | always                    | everything, any status                                                                                      |
| No session                   | redirect to `/`           | –                                                                                                           |

Invitation guests can delete their own photos (privacy: "I didn't mean to upload that").

### Guest `/zdjecia`

```
Zdjęcia
Podzielcie się zdjęciami z naszego dnia…
┌──────────────────────────────┐
│ [📷  Dodaj zdjęcia ]  (big)  │   ← picker, multiple, image/* + HEIC
│ Podpis: [Ania i Tomek    ]   │   ← table sessions only, remembered locally
│ ▸ IMG_2031.HEIC  ███████░ 70% │
│ ✓ IMG_2032.JPG   gotowe       │
└──────────────────────────────┘
124 zdjęcia
[▢][▢][▢]
[▢][▢][▢]   ← 3-col square thumbs (4 on wider), newest first
[ Pokaż więcej ]
```

- One file per request, two at a time, via XHR for progress. Client-side size
  and type pre-check (server re-checks everything).
- When a batch finishes the page refreshes; own `processing` photos show as
  placeholder tiles and the page re-polls (every 4 s, bounded) until they're ready.
- Viewer: full-screen dialog, display image, uploader + time, prev/next buttons
  (44 px), swipe, arrow keys, Esc, "Pobierz" (display WebP), "Usuń" on own photos.
- 48 photos per page, "Pokaż więcej" loads the next page (keyset cursor).

### Admin `/admin/zdjecia`

- Stats strip: visible, hidden, in processing, failed, total size of originals.
- Actions: "Dodaj zdjęcia" (same uploader), "Pobierz ZIP" (visible / all originals).
- Filter tabs via `?status=`: Widoczne · Ukryte · Błędy i przetwarzane · Wszystkie.
- Grid with selection checkboxes; bulk bar: Ukryj · Przywróć · Usuń (confirm).
- Tile menu: Podgląd, Ukryj/Przywróć, Pobierz oryginał, Ponów (failed), Usuń.
- 120 per page with `?page=`.
- Table QR card: QR SVG, the link, PNG download for printing; regeneration stays
  in Ustawienia.

## How (decided)

- **No schema change.** The photo row id equals the UUID in its file names, so
  `/media` resolves a request to a row by parsing the file name.
- `POST /api/photos`: Origin check → session (admin / invitation with version
  check / table) → feature toggle → rate limit (`photoUpload` per invitation,
  `photoUploadTable` per IP) → busboy stream to `originals/{yyyy}/{id}.part`
  with `MAX_UPLOAD_MB` limit → `file-type` sniff (jpeg/png/webp/heic/heif) →
  rename to the real extension → insert row (`processing`) → enqueue
  `photo.process` → `201 {id}`. Uploader name: invitation display name, the
  typed caption (table), or the admin's name.
- Worker `photo.process`: HEIC → JPEG (heic-convert) → sharp `rotate()` →
  display (≤2048 px, WebP q80) and thumb (≤480 px, WebP q72), metadata stripped
  → row `ready` with width/height/paths. Final failure after retries → `failed`
  with error. Idempotent: rewrites derivatives; skips rows no longer `processing`.
- `GET /media/(display|thumbs)/{yyyy}/{id}.webp`: session check against the
  access rules above; `?download=1` adds `Content-Disposition`; `private,
immutable` caching.
- `GET /w/[tableToken]`: rate limit, `safeEqual` against settings, table cookie,
  redirect to `/zdjecia`.
- Admin routes under `/admin/zdjecia/`: `zip` (streamed `ZipArchive`, store
  mode, `YYYY-MM-DD_HHMM_<uploader>_<id8>.<ext>` names), `oryginal/[id]`,
  `qr.png`. All call `requireAdmin()`.
- Server Actions: admin `setPhotosHidden`, `deletePhotos`, `retryPhoto`; guest
  `loadMorePhotos`, `deleteOwnPhoto`. All zod-validated
  (`src/lib/validation/photos.ts`).
- Shared server code in `src/lib/photos/` (queries, access, file deletion).
- `<img>` (not the Next optimizer, which would fetch `/media` without cookies).

## Left to the builder

Exact copy, icons, breakpoints, and the toast wording.

## Plan

1. Validation schemas, `lib/photos` (access, queries, file deletion), pl strings.
2. `POST /api/photos`, `/media`, `/w/[tableToken]`.
3. Worker pipeline + heic-convert typings.
4. Guest page: uploader, gallery, viewer, actions.
5. Admin page: stats, filters, grid + bulk actions, uploader, ZIP / original / QR routes.
6. `pnpm lint && pnpm typecheck`, build check, end-to-end smoke test against
   dev DB, admin screenshots.
