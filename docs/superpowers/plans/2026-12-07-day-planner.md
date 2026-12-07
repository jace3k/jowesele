# Day Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `/admin/plan` into a run-of-day planner with per-helper secret links (`/ekipa/[token]`) and a public guest timeline on `/plan`, all from one list of steps.

**Architecture:** `schedule_items` switches from clock-only `time` to `starts_at timestamptz` and gains `location`, `private_note`, `visible_to_guests`. New `crew_members` + `schedule_item_crew` tables. Read-side loaders per audience live in `src/lib/schedule/` and select only columns that audience may see; mutations are Server Actions in `src/app/admin/(panel)/plan/actions.ts`.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Drizzle + postgres.js, zod, shadcn/ui, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-07-day-planner-design.md`

## Global Constraints

- Project has **no automated tests by design** (CLAUDE.md): do not add any. Each task is verified with `pnpm lint && pnpm typecheck` plus the manual/screenshot checks it names.
- Work in place on `main`, commit after each task (small imperative English messages, `Co-Authored-By` trailer).
- All UI strings Polish, in `src/content/pl.ts`; identifiers/comments English.
- `requireAdmin()` first in every admin page and Server Action; every mutation zod-validated (`src/lib/validation/schedule.ts`, `src/lib/validation/crew.ts`).
- Dates stored UTC, entered/shown in `Europe/Warsaw` via `src/lib/dates.ts` (`toWarsawLocalInput`, `fromWarsawLocalInput`, `formatTime`, `formatDayMonth`).
- Tap targets `min-h-11`; WCAG AA in light and dark.
- No new runtime dependency.
- Next 16: `params` are Promises; check `node_modules/next/dist/docs/` before using an unfamiliar API.

## Review Focus

1. **Step after midnight** (00:00 on a reception that starts 17:00): must sort last, display its date in admin, and shift correctly. → Task 1 seed includes one; Task 4 manual check shifts across midnight.
2. **Private note leakage**: a helper not assigned to a step, or any guest, must never receive `private_note` in the RSC payload. → Task 5/6 verify by viewing page source / network for a seeded note string.
3. **Regenerated helper link**: old URL must 404 immediately. → Task 4 manual check.
4. **Malformed/oversized token or brute force on `/ekipa/*`**: rejected before DB, rate-limited. → Task 5 manual check with a 5-char and 200-char token.
5. **Editing an event's start time** moves its steps; editing other fields doesn't. → Task 3 manual check.

---

### Task 1: Schema, migration, seed

**Files:**
- Modify: `src/db/schema/events.ts` (`scheduleItems`)
- Create: `src/db/schema/crew.ts`; export from `src/db/schema/index.ts`
- Modify: `src/db/schema/relations.ts`
- Create: `src/db/migrations/<generated>_day-planner.sql`
- Modify: `src/db/seed.ts`

**Interfaces:**
- Produces: `scheduleItems` with columns `startsAt` (tstz, not null), `title`, `description`, `location`, `privateNote`, `visibleToGuests` (bool, default true), `sortOrder`; index `schedule_items_event_starts_idx` on `(eventId, startsAt)`. `crewMembers`: `id, name, role, phone, email, adminNote, showAsContact (bool default false), token (text unique not null), sortOrder, timestamps`. `scheduleItemCrew`: `scheduleItemId`, `crewMemberId` (both cascade), pk on both, index `schedule_item_crew_member_idx` on `crewMemberId`.

- [ ] **Step 1:** Edit the schema files per the Interfaces block. Remove `time` from `scheduleItems`.
- [ ] **Step 2:** Run `pnpm db:generate --name day-planner`. Hand-edit the generated SQL **before applying** so `starts_at` is added nullable, backfilled, then set `NOT NULL`, then `time` dropped. Backfill:

```sql
UPDATE schedule_items si SET starts_at =
  ((e.starts_at AT TIME ZONE 'Europe/Warsaw')::date
    + CASE WHEN si.time < (e.starts_at AT TIME ZONE 'Europe/Warsaw')::time
           THEN 1 ELSE 0 END
    + si.time) AT TIME ZONE 'Europe/Warsaw'
FROM events e WHERE e.id = si.event_id;
```

- [ ] **Step 3:** Run `pnpm db:migrate`. Expected: applies cleanly; `pnpm db:studio` shows `starts_at` populated.
- [ ] **Step 4:** Update `src/db/seed.ts`: compute `startsAt` from the event day (helper `at(eventStartsAt, "HH:MM", nextDay?)` local to seed, using `fromWarsawLocalInput`); add an "Oczepiny" step at 00:00 next day with a `privateNote`; one step with `visibleToGuests: false` ("Zapłacić zespołowi"); three crew members (DJ, Fotograf, Wodzirej with `showAsContact: true`) using `generateToken()`; assignments incl. one step with two helpers. Print each helper's `/ekipa/<token>` URL alongside the guest links. Add `crewMembers`, `scheduleItemCrew` to the truncate list.
- [ ] **Step 5:** `pnpm db:seed` then `pnpm lint && pnpm typecheck`. Expected: seed prints helper links; both checks pass.
- [ ] **Step 6:** Commit `feat(plan): schedule timestamps, crew tables and seed`.

### Task 2: Validation, tokens, rate limiter, loaders

**Files:**
- Create: `src/lib/validation/schedule.ts`, `src/lib/validation/crew.ts`
- Modify: `src/lib/tokens.ts`, `src/lib/rate-limit.ts`
- Create: `src/lib/schedule/admin.ts`, `src/lib/schedule/crew-view.ts`, `src/lib/schedule/guest-view.ts` (each `import "server-only"`)

**Interfaces:**
- Produces:
  - `scheduleItemSchema`: `{ eventId: uuid, startsAt: string (datetime-local, parsed via fromWarsawLocalInput → Date, error if null), title: trim 1–120, location?: trim ≤120, description?: trim ≤2000, privateNote?: trim ≤2000, visibleToGuests: boolean, crewIds: uuid[] ≤20 }`; empty strings → `null`.
  - `shiftSchema`: `{ itemId: uuid, minutes: int, -720…720, ≠0 }`.
  - `crewMemberSchema`: `{ name: 1–80, role: 1–60, phone?: ≤30, email?: email, adminNote?: ≤2000, showAsContact: boolean }`.
  - `isWellFormedCrewToken(v: unknown): v is string` — `/^[A-Za-z0-9_-]{22}$/`.
  - limiter `crewLookup` (points 20, duration 15·60, keyPrefix `"crew"`).
  - `getAdminPlan(): Promise<{ events: AdminPlanEvent[]; crew: AdminCrewRow[] }>` — events by `sortOrder, startsAt`, each with items ordered `startsAt, sortOrder` incl. all columns and `crew: {id,name,role}[]`; crew rows incl. `itemCount`.
  - `getCrewView(token: string): Promise<CrewView | null>` — `{ member: {name, role}, events: {id,name,startsAt,venueName, items: {id, startsAt, title, location, description, mine: boolean, privateNote: string|null /* only when mine */, with: {name, role}[] /* only when mine, excluding self */}[]}[], contacts: {name, phone}[] }`. Contacts = `settings.contactPhones` + crew with `showAsContact` and a phone (excluding self). Events = only those where member has ≥1 item.
  - `getGuestPlan(eventIds: string[] | "all"): Promise<{id,name,startsAt,venueName, items:{id,startsAt,title,location,description}[]}[]>` — only `visibleToGuests`; select list must not include `privateNote`.

- [ ] **Step 1:** Implement the files per Interfaces. In `getCrewView`, fetch `private_note` only for the member's assigned item ids (separate query or `CASE WHEN` in SQL), never filter it out in JS after loading.
- [ ] **Step 2:** `pnpm lint && pnpm typecheck`. Expected: pass.
- [ ] **Step 3:** Commit `feat(plan): validation, crew token check and plan loaders`.

### Task 3: Server Actions + event-move hook

**Files:**
- Create: `src/app/admin/(panel)/plan/actions.ts`
- Modify: `src/app/admin/(panel)/wydarzenia/actions.ts` (`updateEvent`)

**Interfaces:**
- Consumes: Task 2 schemas.
- Produces (all `"use server"`, start with `requireAdmin()`, return `{ok:true} | {ok:false, error:"invalid", fields} | {ok:false, error:"notFound"}` like `SaveEventResult`; revalidate `/admin/plan` and `/plan`):
  - `saveScheduleItem(id: string | null, input: unknown)` — insert/update + replace `schedule_item_crew` rows in one transaction.
  - `deleteScheduleItem(id: unknown)`
  - `shiftScheduleItems(input: unknown)` — single UPDATE: `starts_at = starts_at + make_interval(mins => n)` where `event_id = anchor.event_id AND (starts_at, sort_order, id) >= (anchor.starts_at, anchor.sort_order, anchor.id)`; returns `{ok:true, moved: number}`.
  - `saveCrewMember(id: string | null, input: unknown)` — insert generates token via `generateToken()`.
  - `deleteCrewMember(id: unknown)`
  - `regenerateCrewToken(id: unknown)` — new `generateToken()`.

- [ ] **Step 1:** Implement actions.
- [ ] **Step 2:** In `updateEvent`, wrap in a transaction: read old `starts_at`, update the event, and if it changed run `UPDATE schedule_items SET starts_at = starts_at + ($new - $old) WHERE event_id = $id`. Also revalidate `/admin/plan`.
- [ ] **Step 3:** `pnpm lint && pnpm typecheck`. Manual: in `/admin/wydarzenia/<id>` move the reception start by +1 h; in `db:studio` its steps moved +1 h; edit only the name → steps unchanged.
- [ ] **Step 4:** Commit `feat(plan): schedule and crew server actions; event moves carry steps`.

### Task 4: Admin `/admin/plan` UI

**Files:**
- Modify: `src/app/admin/(panel)/plan/page.tsx`
- Create: `src/components/admin/plan/plan-tabs.tsx`, `schedule-list.tsx`, `schedule-item-dialog.tsx`, `shift-dialog.tsx`, `crew-list.tsx`, `crew-dialog.tsx`
- Modify: `src/content/pl.ts` (`pl.admin.plan`, `pl.admin.crew`)

**Interfaces:**
- Consumes: `getAdminPlan()`, Task 3 actions, `CopyButton`, `AdminPage`, `env.APP_URL` for absolute helper links.

- [ ] **Step 1:** Page: `requireAdmin()` via layout plus explicit call, `getAdminPlan()`, tab from `?tab=` (event slug or `ekipa`, default first event). Empty state when no events → link `/admin/wydarzenia/nowe`.
- [ ] **Step 2:** Event tab per spec sketch: time (`formatTime`), date tag when Warsaw day ≠ event's Warsaw day (`formatDayMonth`), title, location, eye icon + sr-only label for `visibleToGuests`, helper names, lock icon when `privateNote`. Row menu: edit / "Przesuń ten i kolejne…" / delete (confirm). "Dodaj punkt" opens dialog with `startsAt` defaulting to event start.
- [ ] **Step 3:** Ekipa tab: rows with name, role, phone (`tel:`), item count, "Kopiuj link", "Nowy link" (confirm text: old link stops working), edit, delete.
- [ ] **Step 4:** `pnpm lint && pnpm typecheck`; `pnpm admin:shot --themes light,dark --sizes 1440x900,390x844 /admin/plan "/admin/plan?tab=ekipa"`; inspect PNGs in `.impeccable/review/shots/` for layout, contrast, 44px targets.
- [ ] **Step 5:** Manual: shift "Oczepiny" −30 then +30 (crosses midnight both ways, order stays right); regenerate a helper's link → old URL 404s (after Task 5) — note to recheck.
- [ ] **Step 6:** Commit `feat(admin): day planner with steps, shift and crew links`.

### Task 5: Helper page `/ekipa/[token]`

**Files:**
- Create: `src/app/ekipa/[token]/page.tsx`, `src/app/ekipa/[token]/not-found.tsx`, `src/components/plan/crew-timeline.tsx`
- Modify: `public/sw.js` (never-cache `/ekipa/`, bump `VERSION`), `src/content/pl.ts` (`pl.crewPage`)

**Interfaces:**
- Consumes: `isWellFormedCrewToken`, `consume("crewLookup", clientIp(headers))`, `getCrewView`.

- [ ] **Step 1:** Page: `await params`; malformed → `notFound()`; rate limited → render "spróbuj później" message; `getCrewView` null → `notFound()`. `generateMetadata` returns `robots: {index:false, follow:false}`, `referrer: "no-referrer"`. No `site_ready` check (spec).
- [ ] **Step 2:** `CrewTimeline` per spec sketch: event headers, own steps highlighted (border + background, plus text marker for non-colour cue), note and "razem z" on own steps, contacts with `tel:` links. Phone-first, large time column.
- [ ] **Step 3:** `pnpm lint && pnpm typecheck`. Manual: open seeded DJ link on 390px width; view-source / RSC payload search for the Wodzirej-only note string → absent; 5-char and 200-char tokens → 404; recheck regenerated link → 404.
- [ ] **Step 4:** Commit `feat(plan): helper page with personal timeline`.

### Task 6: Guest `/plan`

**Files:**
- Modify: `src/app/(guest)/plan/page.tsx`
- Create: `src/components/plan/guest-timeline.tsx`
- Modify: `src/content/pl.ts` if new strings

**Interfaces:**
- Consumes: `getGuestPlan`, guest session pattern from an implemented guest page (`getCurrentInvitation()` / `readGuestSession()` in `src/lib/invitation-access.ts`, `src/lib/guest-session.ts`).

- [ ] **Step 1:** Invitation session → event ids from `invitation_events`; table session → `"all"`; no session → same handling as other guest pages. Render per-event timeline (time, title, location, description). Empty state when no visible steps.
- [ ] **Step 2:** `pnpm lint && pnpm typecheck`. Manual: open a seeded guest link, `/plan` shows only invited events, hides "Zapłacić zespołowi", payload has no private note string.
- [ ] **Step 3:** Commit `feat(guest): plan dnia timeline`.
