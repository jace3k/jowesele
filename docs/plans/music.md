# Muzyka (music): plan

Branch: `worktree-agent-ae20097af4bb49084`. Owner: autonomous run (2026-12-08).

## Status

- [x] 1. Schema: song request kind/status/DJ status/link/dedication/requester, votes, key moments, music settings + migrations
- [x] 2. Shared lib: link parser (Spotify/YouTube/Tidal/Apple Music → platform + id), validation, access rules, queries
- [x] 3. Settings: music toggles (`under`), request limit, request deadline; DJ share token
- [x] 4. Guest page `/muzyka`: key moments, request form, own requests, public list with votes
- [x] 5. Guest Server Actions (zod, rate limit, limit/deadline, ownership checks, dedupe into a vote)
- [x] 6. Admin `/admin/muzyka`: stats, filters, search, sort, moderation (bulk), DJ status, merge duplicates, manual add
- [x] 7. Admin key moments `/admin/muzyka/momenty` (add/edit/delete/reorder, surprise toggle)
- [x] 8. CSV export for the DJ
- [x] 9. Printable DJ list `/admin/muzyka/druk` ((bare) group)
- [x] 10. Read-only DJ share link `/dj/[token]` + admin card to create/regenerate/turn off
- [x] 11. Seed, CLAUDE.md section, lint + typecheck, screenshots, curl smoke tests

Done notes:

- Migrations: `0013_music` (add-only, backfills `normalized_key` for older rows) and `0014_music_drop_url` (drops the old free-text `url`; any value in it is lost, there was no data). Two steps because drizzle-kit asks interactively about rename vs drop.
- Guest Server Actions were exercised over HTTP with real invitation and table-QR cookies (invalid link, Apple Music link, dedupe into a vote, do-not-play, per-invitation limit, deadline, voting on own/others, deleting others'/own, no session). Admin actions likewise with an admin session (merge duplicates, bad link, add + reorder a moment, DJ link create / regenerate / disable, guest cookie rejected). No browser driver on guest pages (CLAUDE.md); the client-side interactions (optimistic votes, sort switch, dialogs) were reviewed but not clicked through.
- Admin pages were screenshotted (light/dark, 1440 and 390 wide).
- Guest list hides do-not-play wishes, the couple's must-play list, pending/hidden requests and DJ-rejected songs; the DJ sheet shows only approved rows.

## What the market offers (and what we take)

| Product pattern                                               | Seen in                                           | Here                                                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Song request field on the RSVP / wedding site                 | Zola, The Knot, Joy, WeddingWire                  | Yes: title, artist, optional link                                                                                                              |
| Paste a streaming link                                        | Joy (Spotify), DJ tools (DJ Intelligence, Vibo)   | Yes, parsed server-side into platform + id only (no oEmbed, no embeds, no third-party requests); we render a plain outbound link               |
| Dedication / note to the DJ                                   | DJ request apps ("shout-out")                     | Yes: one optional dedication per request                                                                                                       |
| Upvotes on others' requests                                   | Vibo, Spotify collaborative "likes", request apps | Yes: one vote per household per request; list sorted by votes                                                                                  |
| "Must play" / "do not play" lists                             | DJ planning forms (Vibo, DJ Event Planner, Zola)  | Yes: the couple's must-play list and do-not-play wishes (guests may ask for a "please don't play")                                             |
| Key moments (entrance, first dance, cake, bouquet, last song) | DJ planning timelines, Vibo "special songs"       | Yes: managed by the couple, shown to guests; can be marked a surprise (song hidden from guests)                                                |
| Request limits and deadlines                                  | Vibo guest request limits, RSVP cut-offs          | Yes: per-household limit and an optional deadline in settings                                                                                  |
| Moderation                                                    | Vibo "approve guest requests"                     | Yes: approve / hide / delete, bulk; optional pre-moderation; light profanity check flags requests                                              |
| Duplicate handling                                            | DJ tools merge requests                           | Yes: normalised title + artist key; a guest re-requesting becomes a vote; admin can merge duplicates (requesters + votes move to the kept one) |
| DJ status (planned / played / rejected)                       | DJ request apps                                   | Yes                                                                                                                                            |
| Export / share with the DJ                                    | Vibo DJ share, PDF exports                        | Yes: CSV (semicolon, BOM), printable list, read-only secret DJ link (regenerate to revoke)                                                     |
| Live requests on the wedding day                              | QR-code request apps                              | Yes: table-QR sessions may request (name optional, rate-limited per IP)                                                                        |
| Spotify playlist sync / embedded players                      | Joy, Zola Spotify integration                     | No: would need third-party runtime requests and OAuth                                                                                          |

## Data model

`song_requests` (existing table, extended):

- `kind` enum `song_kind`: `request | must_play | do_not_play` (guests: request or do_not_play; must_play is the couple's)
- `source` enum `song_source`: `invitation | table | admin`
- `title` (≤ 120), `artist` (≤ 120, nullable), `requester_name` (≤ 80, nullable), `dedication` (≤ 280, nullable)
- `link_platform` enum `song_platform` (`spotify | youtube | tidal | apple_music`) + `link_id` (replaces `url`)
- `status` enum `song_status`: `pending | approved | hidden`
- `dj_status` enum `song_dj_status`: `new | planned | played | rejected`
- `normalized_key` text: folded title + artist, for duplicate detection
- `flagged` bool
- indexes on `(status, kind)`, `invitation_id`, `normalized_key`

`song_votes`: `(request_id, invitation_id)` primary key, cascade.

`music_moments`: `id, position, label, title, artist, link_platform, link_id, note, surprise, timestamps`.

`settings` (new): `music_enabled` (true), `music_moderation` (false), `music_public` (true), `music_request_limit` (5), `music_request_deadline` (timestamptz null), `dj_share_token` (text null: null = link off).

## Access rules

Viewer = `getPhotoViewer()` (admin / invitation / table).

- request: `musicEnabled` and before the deadline, invitation (≤ limit) or table session; admins always
- see the guest list: admin always; guests when `musicPublic` (approved requests and do-not-play wishes)
- vote: invitation sessions only, on approved `request` rows that aren't their own, when public
- own requests: invitation sees its own with status; may delete while the DJ hasn't acted (`dj_status = new`)
- key moments: visible to everyone who sees the page; surprises show the label only
- rate limit: `songRequest` limiter (10/h) keyed by invitation id, or IP for table sessions; DJ link lookups: `djLookup` (20/15 min per IP)

## Pages

- Guest `/muzyka`: lead, closed/deadline notices, key moments, form (wish type, title, artist, link, dedication, name for table sessions), own requests, guest list sorted by votes with vote buttons and "Pokaż więcej".
- Admin `/admin/muzyka`: tabs (Prośby / Kluczowe momenty / Dla DJ-a), stats, status + type filters, search, sort (votes / newest / title), cards with moderation, DJ status, merge, bulk actions, add dialog.
- Admin `/admin/muzyka/momenty`: key moments editor.
- Admin `/admin/muzyka/dj`: DJ share link (create / copy / regenerate / turn off), CSV, print.
- `/admin/muzyka/eksport.csv`, `/admin/muzyka/druk` (print layout), `/dj/[token]` (same sheet, read-only, no cookie).

## Follow-ups (not in this run)

- DJ marking songs as played through the share link (would need a write-capable token).
- Spotify playlist export (needs OAuth and third-party requests).
