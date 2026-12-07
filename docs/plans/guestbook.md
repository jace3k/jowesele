# Księga gości (guestbook): plan

Branch: `worktree-guestbook`. Owner: overnight autonomous run (2026-12-08).

## Status

- [x] 1. Schema: status enum, signature, prompt, pinned, couple reply, time capsule, source, hearts table + migration
- [x] 2. Settings: moderation mode, guestbook visible to guests, table-QR writing; settings form + validation
- [x] 3. Shared lib: validation schemas, viewer/access rules, queries, light profanity check
- [x] 4. Guest page `/ksiega-gosci`: form (prompts, signature pad, time capsule), own entries (edit/delete), public wall with hearts and couple replies
- [x] 5. Guest Server Actions (zod, rate limit, ownership checks)
- [x] 6. Admin `/admin/ksiega-gosci`: stats, filters, search, moderation (approve/hide/delete, bulk), pin, reply, manual entry, unseal capsule
- [x] 7. Admin CSV export
- [x] 8. Admin printable keepsake (`/admin/ksiega-gosci/druk`, print-to-PDF layout)
- [x] 9. Admin live wall / slideshow for the wedding-day screen (`/admin/ksiega-gosci/pokaz`)
- [x] 10. Seed sample entries, polish, lint + typecheck, screenshots

Done notes:

- Guest form submission, edit/delete and hearts were verified by code review and server-rendered smoke tests (HTTP with a real invitation cookie), not by a browser driver: CLAUDE.md limits browser checks to `/admin`.
- Migrations: `0011_guestbook` (add + backfill `approved` → `status`) and `0012_guestbook_drop_approved` (generated in two steps because drizzle-kit asks interactively about rename vs drop).
- Print/wall pages live in the `src/app/admin/(bare)` route group (auth via `requireAdmin()` in its layout and each page, no panel shell).

## What the market offers (and what we take)

| Product pattern | Seen in | Here |
| --- | --- | --- |
| Digital guestbook on the wedding site, messages with moderation | Joy, Zola, The Knot, WeddingWire | Yes: core feature, pre- or post-moderation switch |
| Writing prompts ("advice for the couple", "favourite memory") | Kudoboard, Joy prompts, printed guestbook alternatives | Yes: prompt chips in `pl.ts` |
| Hand-drawn signature / doodle | Signature frames, iPad guestbook kiosks | Yes: canvas signature pad, stored as compact SVG path data (no files) |
| Likes / hearts on messages | Kudoboard, social walls | Yes: one heart per invitation per entry |
| Couple's reply / thank-you | Joy messages | Yes: reply shown under the entry |
| Pinned / favourite messages | Kudoboard | Yes: pinned first on the guest wall and in the keepsake |
| Live wall / slideshow on a projector | Wedbox, Kululu, "social wall" services | Yes: admin-only full-screen auto-rotating wall that polls for new entries |
| Printed keepsake book / PDF | Kudoboard print, Joy book | Yes: print-optimised page (browser "Save as PDF"), pinned first, signatures included |
| Time capsule ("open on your 1st anniversary") | Time-capsule guestbook services | Yes: sealed entries, hidden from the couple until the anniversary (admin can unseal) |
| Wedding-day writing from the table QR | Table-card QR guestbooks | Yes: table sessions may write (name required), when enabled |
| Audio / video guestbook (phone, video messages) | Fête/After the Tone audio phones, Vibely video | No: needs media storage/transcoding; noted as a follow-up (could reuse the photo pipeline) |
| CSV export | most | Yes |
| Email notification on new entry | Joy | Deferred: notification jobs are still a stub (`TODO(notifications)`) |

## Data model

`guestbook_entries` (existing table, extended):

- `status` enum `guestbook_status`: `pending | approved | hidden` (replaces `approved` boolean; migration maps true → approved, false → pending)
- `source` enum `guestbook_source`: `invitation | table | admin`
- `author_name` (≤ 80), `message` (≤ 2000)
- `prompt` text null: key of the chosen prompt (from `pl.guestbook.prompts`)
- `signature` text null: SVG path data `M x y L ...` in a 600×200 box, ≤ 20 kB, validated with a strict regex
- `pinned` bool, `couple_reply` text null (≤ 1000), `replied_at`
- `sealed_until` date null: time capsule; guest wall never shows sealed entries, admin sees them locked until that day
- `flagged` bool: auto-flag when the light profanity check matches (forces pending in post-moderation)
- `approved_at`
- indexes on `(status, created_at)`, `invitation_id`

`guestbook_hearts`: `(entry_id, invitation_id)` primary key, cascade on delete.

`settings` (new columns):

- `guestbook_moderation` bool default true: true = entries wait for approval, false = shown immediately (flagged ones still wait)
- `guestbook_public` bool default true: approved entries are visible to other guests (off = guests see only their own)
- `guestbook_table_writing` bool default true: table-QR sessions may write

## Access rules

Viewer = `getPhotoViewer()` (admin / invitation / table), reused.

- write: `guestbookEnabled` and (invitation, or table with `guestbookTableWriting`, or admin); invitations capped at 10 entries
- read wall: admin always; guests when `guestbookPublic` (approved, not sealed or seal passed? no: sealed are never on the wall)
- own entries: invitation sees its own entries with status; may edit/delete while `pending` or within 30 min of creation
- hearts: invitation sessions only (one per entry); table sessions see counts only
- rate limit: existing `guestbook` limiter (5/h) keyed by invitation id or IP for table sessions

## Pages

Guest `/ksiega-gosci` (Dworek look):

1. Intro lead + disabled notice when off.
2. Form card: name (prefilled with the household display name), prompt chips (tap inserts a starter sentence), message textarea with counter, optional signature pad (draw/clear, keyboard users can skip), "time capsule" checkbox (opens on the first anniversary), submit. Success state explains moderation.
3. "Twoje wpisy": own entries with status badge, edit/delete.
4. Wall: approved entries, pinned first then newest, signature rendered as inline SVG, prompt label, hearts button, couple reply. "Pokaż więcej" pagination.

Admin `/admin/ksiega-gosci` (Palmiarnia look):

- Header actions: add entry (dialog, e.g. transcribe a paper card), CSV export, keepsake print, live wall.
- Status note when guestbook disabled / moderation mode, link to settings.
- Stats: all, pending, approved, hidden, sealed, hearts.
- Filters: pending / approved / hidden / sealed / all (links, `?status=`), search `?q=`.
- Entry cards: author, invitation link, source, time, prompt, message, signature, hearts, flags; actions approve / hide / restore / pin / reply / delete / unseal; bulk approve/hide/delete via selection.
- `/admin/ksiega-gosci/eksport.csv`: CSV (UTF-8 BOM for Excel).
- `/admin/ksiega-gosci/druk`: print layout (A5-ish cards, page breaks, no chrome), pinned first.
- `/admin/ksiega-gosci/pokaz`: full-screen dark wall that cycles approved entries every 10 s and polls every 20 s for new ones.

## Follow-ups (not in this run)

- Audio/video messages, email notification to the couple, guest-facing printable PDF.
