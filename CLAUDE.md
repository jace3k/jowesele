# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

A private wedding guest web app (~50–300 guests) running on a single Ubuntu VPS in Docker Compose. Each household gets a printed invitation with a unique QR code → `/g/[token]` → signed cookie → personalized app, with no login. Two admin accounts (the couple) manage everything under `/admin`.

The guest and admin features are built. Mark any new gap with a `TODO(<area>)` comment (or `PagePlaceholder` for an unbuilt page) so `grep -rn "TODO(" src scripts public` finds it; at the moment it finds none.

## Workflow rules

- No automated tests: don't write any (the test suites were removed on purpose).
- Visual checks of `/admin` are allowed: after UI changes there, screenshot the affected pages with `pnpm admin:shot [--themes light,dark] [--sizes 1440x900,390x844] /admin/<page> ...` (needs `pnpm dev` running) and look at the PNGs in `.impeccable/review/shots/`. It logs in as the local dev-only admin `visual-check@example.invalid`, whose credentials live in the gitignored `.env.dev-admin` (keep that account; recreate it with `ADMIN_PASSWORD=<value from .env.dev-admin> pnpm admin:create --email visual-check@example.invalid --name "Visual check"` if the dev DB is reset). Other browser-driver checks only when the user asks.
- Keep answers short and concrete.
- Work done in a worktree is merged into local `main` at the end, without asking. Commit in the worktree (after `pnpm lint && pnpm typecheck`), leave it with `ExitWorktree` (`action: "keep"`), then run `git merge --no-ff <branch>` in the main checkout. If the work is unfinished, checks fail, the merge conflicts in a way you can't safely resolve, or the main checkout isn't on `main`, don't merge; say why. This does not cover pushing `main`.

## Hard rules

- **Polish UI, English code.** All user-facing strings are Polish and live in `src/content/pl.ts` (no i18n library). Identifiers, comments, commit messages and docs are English. Content the couple edits (schedule, venues, accommodation…) lives in the DB, not in `pl.ts`.
- **Mobile-first and accessible** (older guests): tap targets ≥ 44px (`min-h-11`), readable sizes, WCAG AA contrast.
- **Every mutation is validated with zod on the server.** Shared schemas live in `src/lib/validation/`; the client form reuses them for UX only.
- **Admin authorization is never done in `proxy.ts` alone.** The proxy only checks that an auth cookie exists. Every admin page, Server Action and route handler must call `requireAdmin()` (`src/lib/auth/session.ts`). Guest data access must verify the guest session and that requested rows belong to that invitation.
- **Route handlers that mutate state** (e.g. `POST /api/photos`) must check `Origin` against `APP_URL`. Server Actions get this check from Next.
- **Dates:** stored as `timestamptz` (UTC); displayed in `Europe/Warsaw` via `src/lib/dates.ts` (`Intl` `pl-PL`).
- **No third-party runtime requests:** no analytics, and fonts only through `next/font` (self-hosted at build time).
- Native/wasm packages (`sharp`, `@node-rs/argon2`, `heic-decode`) stay external: they're listed in `next.config.ts` `serverExternalPackages` and in `external` in `scripts/build-node.mjs`. A new native dependency must be added to both.
- Before using a Next.js API, check the bundled docs in `node_modules/next/dist/docs/` (Next 16: `middleware` is now `proxy.ts`, `params` are Promises, typed `PageProps` / `LayoutProps` / `RouteContext` globals come from `next typegen`).

## Commands

```bash
pnpm db:up                 # dev Postgres in Docker (port from DEV_DB_PORT, default 5432)
pnpm db:migrate            # apply committed SQL migrations
pnpm db:seed               # DESTRUCTIVE: truncate + Polish sample data, prints guest links
pnpm admin:create          # create/reset an admin (flags: --email --name; env ADMIN_PASSWORD)
pnpm admin:shot            # dev-only admin screenshots via playwright-core (see Workflow rules)
pnpm icons:generate        # regenerate PWA icons + favicon (public/icons, src/app/favicon.ico)
pnpm flowers:generate      # redraw the invitation flowers (src/assets/flowers-*.webp)
pnpm data:purge            # RODO purge after the wedding: dry run; --apply [--force] [--originals] [--crew]
pnpm dev                   # Next.js dev server on :3000
pnpm worker                # pg-boss worker (photo processing, notifications)

pnpm lint && pnpm typecheck                # run both before every commit
pnpm format                                # Prettier (with Tailwind class sorting)

pnpm db:generate --name <change>   # after editing src/db/schema/*: generate a migration and commit it
pnpm db:studio
pnpm email:preview                 # React Email preview of src/emails on :3001
pnpm build                         # next build + esbuild bundles into dist/
```

`pnpm typecheck` runs `next typegen` first, so the route-type globals exist.

## Architecture

### Three runtimes, one codebase

1. **Next.js server** (`src/app`). Standalone output, `cacheComponents` deliberately **off**. The root layout calls `connection()`, so **every page renders dynamically**: `src/proxy.ts` sets a per-request CSP nonce, and static HTML would have its scripts blocked. Don't add static or ISR pages.
2. **Worker** (`src/worker/index.ts`). A separate container from the same image. It consumes pg-boss jobs and runs photo processing at concurrency `PHOTO_WORKER_CONCURRENCY`.
3. **CLI scripts** (`scripts/*.ts`, `src/db/seed.ts`).

Runtimes 2 and 3 are **bundled with esbuild** by `scripts/build-node.mjs`, never run through tsx. esbuild resolves `@/`, aliases the `server-only` marker to a no-op, and produces exactly the `dist/*.mjs` files that run in Docker. `pnpm worker` and `pnpm db:seed` are `build-node.mjs --run <entry>`, which bundles to `dist/.run/` and loads `.env`. A new entrypoint goes into `entries` in that file.

Code shared by all three runtimes (`src/db`, `src/lib/env.ts`, `src/jobs`, `src/lib/notifications`, `src/lib/storage.ts`…) must **not** import `next/*`. Next-only modules import `"server-only"`.

### Config

`src/lib/env.ts` validates all env vars with zod, lazily on first access, and fails with a readable list. During `next build` (`NEXT_PHASE`) it fills placeholders so the build needs no secrets. Every new variable goes in `env.ts` **and** `.env.example` (documented).

### Data

Drizzle ORM with the postgres.js driver (`src/db/index.ts`), schema split by area under `src/db/schema/`. SQL migrations in `src/db/migrations/` are generated by drizzle-kit and committed; never edit an applied migration. pg-boss owns the `pgboss` schema and creates it itself, outside the migrations. `settings` is a single row (`id = 1`, enforced by a CHECK constraint). It is the source of truth for wedding date, RSVP deadline and feature toggles. `scripts/migrate.ts` inserts it after the migrations when it is missing (empty couple names, `WEDDING_DATE` or today, `site_ready` off) and never touches an existing row, so env `WEDDING_DATE` only seeds it. Don't rely on the seed for it: the seed refuses to run in production.

### Auth: two separate systems

- **Guests.** `src/lib/guest-session.ts` (Next cookie I/O) wraps `guest-session-core.ts` (pure HMAC signing). The cookie `wesele_guest` holds `{kind, sub, ver, iat}`:
  - `kind: "invitation"`: `sub` is the invitation id and `ver` must equal `invitations.session_version`. Regenerating a token bumps the version, which revokes old cookies.
  - `kind: "table"`: the shared wedding-day table QR (`/w/[tableToken]`, secret `settings.table_qr_token`). It can upload photos, and can see the gallery only when `gallery_public_to_guests` is on. Its `ver` is `tableSessionVersion(token)`, so regenerating the table token revokes old table cookies (checked in `getPhotoViewer()`, `src/lib/photos/viewer.ts`).
- **Admins.** Better Auth (`src/lib/auth/server.ts`): email + password, sign-up disabled, argon2id via `src/lib/auth/password.ts`, built-in rate limiting for sign-in, cookie prefix `wesele-admin`. Its tables are `admin_users`, `admin_sessions`, `admin_accounts` (password in `admin_accounts.password` with `provider_id='credential'`) and `admin_verifications`. Accounts are created only by `scripts/create-admin.ts`.

Invitation tokens (`src/lib/tokens.ts`) are 128-bit base64url strings, 22 chars. Shape-check with `isWellFormedToken` before any DB lookup, and rate-limit lookups (`src/lib/rate-limit.ts`, in-memory because there is a single instance).

### Jobs and notifications

`src/jobs/definitions.ts` is the single registry of job names, zod payload schemas and retry policy. Producers call `enqueue(name, payload)` (`src/jobs/boss.ts`). The worker registers a handler per job.

Outgoing email and SMS always go through a `notification.send` job, never directly from a request: the job retries and writes to `notification_log`. `NotificationService` (`src/lib/notifications/service.ts`) selects drivers from env. `console` is the default for both channels, so dev never sends anything. Real drivers are Resend (email, React Email templates in `src/emails/`) and SMSAPI.pl (`src/lib/sms/smsapi.ts`, `SMS_TEST_MODE` maps to `test=1`). SMS go only to guests with `sms_opt_in`, and consent is timestamped in `sms_opt_in_at`; email likewise needs `email_opt_in`. `settings.notifications_enabled` off hides the invitation's contact section and stops all sending. The handler (`src/jobs/notification-send.ts`) re-checks consent and renders content fresh at send time (`src/lib/notifications/messages.ts`; copy in `pl.notifications`, SMS kept GSM-7). Guests give contact + consent on the invitation card (`saveContacts`, separate from `saveRsvp`). RSVP flow: `saveRsvp` queues `rsvp.confirmation` delayed 10 min with `singletonKey` = invitation id (queue policy `short`, so autosave bursts give one message); the worker's daily cron `rsvp.reminders` (10:00 Warsaw) reminds unanswered households on the `settings.rsvp_reminder_days` thresholds before the deadline, at most once per threshold (deduped via `notification_log`). `/admin/powiadomienia` shows consent stats, the automatic schedule, a manual composer (reminder or thank-you × audience unanswered/attending/all × channels, with a live email/SMS preview for the first recipient, then `enqueueMany`) and the paged `notification_log`.

### Photos

Uploads are stored under `UPLOADS_DIR`, a Docker volume that is **never served statically**: `originals/{yyyy}/{uuid}.{ext}` (private, EXIF intact), plus `display/` and `thumbs/` WebP derivatives with EXIF stripped. The DB stores paths relative to `UPLOADS_DIR`; resolve them with `resolveUploadPath()`, which blocks path traversal. Derived files are served only by `/media/[...path]` after a session check. sharp's prebuilt binaries can't decode HEIC, so HEIC is decoded to raw RGBA by `heic-decode` (libheif wasm) first; its Display P3 ICC profile is spliced back in so colours convert correctly to sRGB. A real iPhone HEIC fixture (iOS 18, HDR gain map) is at `tests/fixtures/IMG_9420.heic` for manual checks.

### Guestbook

`/ksiega-gosci` (guest) and `/admin/ksiega-gosci`. Access rules in `src/lib/guestbook/access.ts` reuse the photo viewer (admin / invitation / table). Entries are `pending | approved | hidden`; settings `guestbook_moderation`, `guestbook_public` and `guestbook_table_writing` decide what goes live and who sees it. Signatures are SVG path data validated by a strict regex (`signatureSchema`), never files. Time capsules (`sealed_until`) are hidden from guests and stay sealed for admins until the first anniversary. `src/lib/guestbook/moderation.ts` only flags entries (forces pending). The keepsake print page and the live wall sit in the shell-less `src/app/admin/(bare)` group.

### Music

`/muzyka` (guest) and `/admin/muzyka` (tabs: requests, `momenty`, `dj`). Access rules in `src/lib/music/access.ts` reuse the photo viewer; settings `music_enabled`, `music_moderation`, `music_public`, `music_request_limit` (per invitation) and `music_request_deadline`. `song_requests.kind` is `request | must_play | do_not_play` (guests can't add must-play), with moderation `status` and a separate `dj_status` (`new | planned | played | rejected`). Pasted streaming links are parsed server-side by `src/lib/music/links.ts` into `link_platform` + `link_id` (the URL is never stored or fetched; canonical links are rebuilt for display). `normalized_key` (`songKey()`) spots duplicates: a household re-requesting a song gets a vote instead, and admins merge duplicates (votes and requesters move to the most-voted row). Votes (`song_votes`) are one per household; requesters auto-vote their own request. The DJ list is printable at `/admin/muzyka/druk` and shared read-only at `/dj/[token]` (`settings.dj_share_token`, null = off, regenerate to revoke, `djLookup` rate limit).

### Admin dashboard

`/admin` is loaded by `getDashboard()` (`src/lib/admin/dashboard.ts`). It reuses `listInvitations()` / `invitationTotals()` for RSVP figures and `getAdminAccommodation()` for hotel figures, so its numbers always match `/admin/zaproszenia` and `/admin/noclegi`; don't re-derive them. Generated to-do items (`generatedTodos()`) are counts that vanish at zero. Household notes have `notes_updated_at` / `notes_handled_at`: `saveRsvp` sets the first and clears the second only when the note text changes, so plain autosaves don't reopen a handled note. The couple's own tasks live in `admin_tasks`, whose `due_on` is a calendar `date` (not `timestamptz`), compared with `daysUntil()`. Actions are in `src/app/admin/(panel)/actions.ts`. CSV downloads (`/admin/zaproszenia/eksport.csv` guest list for the caterer and venue, plus the guestbook and music exports) are admin route handlers built on `csvResponse()` (`src/lib/csv.ts`: semicolons, BOM, formula-injection guard).

### Invitation groups

`/admin/zaproszenia` opens on the group view (`?widok=tabela` is the table). It shows `invitation_groups`, each with nameless colour `invitation_subgroups`. `invitations.subgroup_id` must be a subgroup of the invitation's own `group_id`: code that changes `group_id` clears `subgroup_id` and `board_order`, then calls `pruneSubgroups()` (empty subgroups are deleted).

### Guest menu

`SiteMenu` gets its links from `visibleGuestLinks()` (`src/lib/guest-nav.ts`), called in the guest layout: switched-off features, seating before `seating_visible`, and the RSVP card for table sessions are hidden (admins see all). This is UX only; each page still checks access itself.

Visitors without a session get no menu until the public window opens, 2 Warsaw calendar days before `settings.wedding_date` (`src/lib/guest-access.ts`); it stays open afterwards. Then `/plan` and `/noclegi` (without discount codes) open to everyone; both use `requireInfoAccess()`. `/miejsca` is always public. `site_ready` still gates everything.

### PWA

`src/app/manifest.ts` and the hand-written `public/sw.js`: network-first for pages with a `/offline` fallback, cache-first for `/_next/static`, icons and thumbnails. It never caches `/admin`, `/api`, `/g`, `/w`, `/ekipa`, `/dj` or non-GET requests. Bump `VERSION` in `sw.js` when its caching logic changes. It is registered only in production.

### Deployment

`Dockerfile` builds one image (bookworm-slim, not alpine, for native module reliability) used by the `wesele-app`, `worker` and `migrate` services. `docker/app/entrypoint.sh` builds `DATABASE_URL` from the Docker secret `secrets/postgres_password.txt`; the password must be URL-safe hex. `docker compose exec` skips the entrypoint, so use `docker compose run --rm wesele-app node dist/<script>.mjs` for one-off commands. The stack publishes no ports: it shares the server with the Fitak stacks, whose edge Caddy (`fitak-proxy`) owns 80/443 and TLS. `wesele-app` joins the external `fitak-edge` network (keep that service name unique: every service name on that network is a hostname other stacks resolve; db, worker and backup stay off it), and `scripts/edge-site.sh install` renders `docker/edge/wesele.caddy` with `DOMAIN` into the edge's drop-in directory (`/srv/edge-sites`), validates and reloads; re-run it after changing the template or `DOMAIN`. The edge overwrites `X-Forwarded-For`, which `clientIp()` trusts. The `backup` container runs `scripts/backup.sh` via supercronic (`BACKUP_CRON`). Restores recreate the database because pg-boss partitioned tables break `pg_restore --clean`.

## Conventions

- Commits: small, imperative English messages.
- Prefer Server Components and Server Actions; add `"use client"` only for interactivity.
- shadcn/ui components are in `src/components/ui` (add more with `pnpm dlx shadcn@latest add <name>`). They import `cn` from the `cn` package.
- Guest routes use Polish slugs under `src/app/(guest)/`; admin pages live under `src/app/admin/(panel)/`, whose layout calls `requireAdmin()`. `/admin/login` sits outside that group.
