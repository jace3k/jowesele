# Admin dashboard (`/admin`): design

Status: draft, pending the user's approval.

## Intent

`/admin` ("Podsumowanie") is the first page the couple sees after signing in, and
today it is a placeholder. The couple open it to answer a handful of
questions at a glance and then act on them:

- **Who hasn't answered yet?** So they can nudge or phone those households.
- **What's waiting for our approval?** Guestbook entries and song requests.
- **Who needs a hotel?** So rooms can be arranged.
- **Who asked us something?** Notes guests wrote on their invitation.
- **What do we still have to do?** Both the jobs the app can see and their own
  wedding tasks outside the app.

Caterer and venue figures (per-event head counts, diets, allergies, children)
stay on the page as a smaller section at the bottom.

Success: one look at `/admin` tells the couple what needs them today, every item
links to where it gets done, and the page empties itself as they work.

## Goals

1. A **to-do list** at the top, combining:
   - **generated items**: counts the app derives from data, each linking to the
     place where it is handled, disappearing at zero;
   - **the couple's own tasks**: free-text tasks with an optional due date and
     an optional assignee (one of the two admins), shared by both, ticked off
     when done.
2. **Not answered**: households without an RSVP, showing whether they ever opened
   the invitation (decides "phone them" vs. "nudge them").
3. **Notes**: household notes from guests, each with a **"handled"** mark that
   resets when the guest changes the note.
4. **Hotel**: households that need accommodation, with people count, nights and
   the assigned hotel.
5. **Caterer figures** (smaller, below): per-event attending / declined / pending,
   adults vs. children, diets, allergies, high chairs.

## Non-goals (possible follow-ups)

- Charts, trends over time, or a chart library.
- Live updates / polling: the page is server-rendered on each visit.
- Reminders, notifications or categories for the couple's own tasks.
- Transport and ride-sharing figures (the placeholder mentioned them; not asked for).
- CSV export of the caterer figures (a separate guest-list export is a known gap).
- Per-guest notes: `guest_preferences.notes` exists in the schema but nothing
  writes it (guests only have the household note), so it is ignored.

## Anti-goals

- Numbers that disagree with the page where the thing is handled: RSVP figures
  ("pending", "attending", "responded") mean exactly what `/admin/zaproszenia`
  shows; hotel figures mean exactly what `/admin/noclegi` shows (user's
  decision, see Approaches).
- A to-do list that never empties: generated items vanish at zero, handled
  notes leave the open list, done tasks are tucked away.
- A dashboard that only shows counts without a way to act: every item links to
  where it is handled.

## Constraints (from the project)

- Polish UI strings in `src/content/pl.ts` (`pl.admin.dashboard`); English code.
- `requireAdmin()` in the page and in every Server Action; every mutation
  validated with zod (schemas in `src/lib/validation/`).
- Mobile-first, tap targets ≥ 44px (`min-h-11`), WCAG AA contrast in both admin
  themes (light/dark).
- Dates displayed in `Europe/Warsaw` via `src/lib/dates.ts`.
- Schema change → `pnpm db:generate --name <change>`, migration committed.
- Every page is dynamic already (root layout calls `connection()`), so no cache
  invalidation is needed for the dashboard to show fresh data.
- No automated tests; visual check with `pnpm admin:shot /admin` in light/dark at
  1440x900 and 390x844.

## Approaches considered

- **A. Reuse the invitations list's data (chosen by the user).** The dashboard
  calls `listInvitations()` from `src/lib/admin/invitations.ts`, the same loader
  as `/admin/zaproszenia`, and derives not-answered, notes and caterer figures
  from its rows; `invitationTotals()` supplies the headline numbers. The hotel
  section likewise reuses the Noclegi page's loader, `getAdminAccommodation()`
  (`src/lib/admin/accommodation.ts`). The approval queues and failed photos are
  a few small `count(*)` queries. Numbers cannot disagree with the page each
  section links to. Loading every household per visit (twice) is trivial at
  ≤ 300 guests.
- **Hotel source (user's decision): match `/admin/noclegi`, not the invitations
  page.** The two count differently: Noclegi also counts households that haven't
  answered yet using the couple's preset (`defaultNeedsAccommodation`), counts
  "everyone not declined" as people before an RSVP, and leaves out households
  where nobody is coming. "Who needs a hotel?" is a rooms question and Noclegi is
  where rooms are assigned, so the dashboard follows it. Accepted consequence: the
  hotel figure on the invitations page can differ until everyone has answered.
- **B. Dedicated SQL summary queries.** Fastest, but a second copy of the
  "what counts as answered" rules that can drift from the invitations page.
  Rejected for that reason.
- **Live auto-refresh** was dropped: client-side complexity for two people who
  reload when they want to check.

## Data model changes

### `invitation_logistics.notes_handled_at` (new, `timestamptz`, nullable)

- Set to `now()` by the admin "mark handled" action; set back to `null` by
  "unmark".
- **Reset:** `saveRsvp` (`src/app/(guest)/actions.ts`) sets it to `null` whenever
  the saved household note differs (trimmed) from the stored one. Saves that
  don't change the note leave it alone.
### `invitation_logistics.notes_updated_at` (new, `timestamptz`, nullable)

- Set to `now()` by `saveRsvp` in the same change detection: only when the
  household note text changes (trimmed). `updated_at` can't be used because
  `saveRsvp` upserts the whole row on every autosave.
- Backfill in the migration: `notes_updated_at = updated_at` where `notes` is
  non-empty.
- The Notes list shows and sorts by this date.

- A note is **open** when `notes` is non-empty (trimmed) and `notes_handled_at`
  is null.

### `admin_tasks` (new table)

| column        | type                                   | notes                                   |
|---------------|----------------------------------------|-----------------------------------------|
| `id`          | uuid pk (`id()` helper)                |                                         |
| `title`       | text, not null                         | 1–200 chars after trim                  |
| `due_on`      | `date`, nullable                       | calendar day (see "Calls made")         |
| `assignee_id` | uuid → `admin_users.id`, nullable      | `on delete set null`; null = both       |
| `done_at`     | timestamptz, nullable                  | null = open                             |
| `created_by`  | uuid → `admin_users.id`, nullable      | `on delete set null`                    |
| timestamps    | `...timestamps`                        |                                         |

Index on `(done_at, due_on)`. `admin_users.id` is a uuid (`id()` helper in
`src/db/schema/auth.ts`).

## Data loading

One server loader, e.g. `src/lib/admin/dashboard.ts` (`server-only`), called by
the page:

- `listInvitations()` — **extended**, not duplicated. It gains, per row, what the
  dashboard needs: the household note, `notesHandledAt`, `notesUpdatedAt`, guests' phone/email (already
  loaded), and per-guest detail for the caterer section (per-event statuses with
  `eventId`, diet, allergies, high chair, is-child). The invitations page keeps
  working unchanged on the existing fields. Exact field shape is the builder's.
- `invitationTotals()` for the header numbers (responded / invitations, guests
  attending / declined / pending).
- `listEvents()` for the caterer section's per-event columns.
- `getAdminAccommodation()` (unchanged) for the hotel section and the
  "no hotel assigned" to-do item.
- Settings row: `rsvpDeadline`, `siteReady`, `seatingVisible`,
  `guestbookModeration`, `musicModeration`.
- Counts: `guestbook_entries` with `status = 'pending'`, `song_requests` with
  `status = 'pending'`, `photos` with `status = 'failed'`.
- Admin users (id, name) for the task assignee picker; open + done tasks.

Run the independent queries in parallel (`Promise.all`).

## Screen

Mobile: one column in the order below. Desktop (≥ lg): to-do full width, then
"Not answered" and "Notes" side by side, then hotel full width, then caterer.
Built from the existing admin building blocks (`AdminPage`, `Frame`/`FramePanel`,
the `Stat` card style from the invitations page, shadcn `Button`, `Checkbox`,
`Input`, `Dialog`).

```
Podsumowanie                         RSVP: 38/52 households · 9 days to deadline
┌ Do zrobienia ──────────────────────────────────────────────────┐
│ ⚑ 14 households haven't answered (deadline 17 Dec)     → list  │  generated
│ ⚑ 5 guestbook entries waiting for approval             → open  │
│ ⚑ 2 song requests waiting for approval                 → open  │
│ ⚑ 3 notes unanswered                                   → below │
│ ☐ Confirm cake tasting              Ania · due 12 Dec     ✓ ✎  │  own
│ ☐ Send DJ the final playlist        due 20 Dec            ✓ ✎  │
│ + Add task                                  Done (4) ▸         │
└────────────────────────────────────────────────────────────────┘
┌ Nie odpowiedzieli (14) ───────┐ ┌ Pytania i notatki (3) ──────────┐
│ Kowalscy · never opened  ☎    │ │ Nowakowie · 2 Dec               │
│ Anna Wiśniewska · opened 3×   │ │ "Can we bring a dog?"           │
│ …                     → all   │ │ [Mark handled]  → invitation    │
└───────────────────────────────┘ │ Handled (5) ▸                   │
                                  └─────────────────────────────────┘
┌ Noclegi (9 households · 21 people) ───────────────────────────────┐
│ Zielińscy · 3 people · Fri–Sat · Hotel Pod Lipami        → edit  │
│ Nowakowie · 2 people · Sat · ⚠ no hotel assigned         → edit  │
└───────────────────────────────────────────────────────────────────┘
┌ Dla kuchni i sali (smaller) ──────────────────────────────────────┐
│ Ceremony: 88 attending (79 adults, 9 children) · 6 declined · 20 ? │
│ Reception: …                                                       │
│ Diets: 70 standard · 9 vegetarian · 3 vegan · 2 gluten-free · 1 other │
│ Allergies: Jan Kowalski — nuts; …     High chairs: 3               │
└────────────────────────────────────────────────────────────────────┘
```

### Header

Responded households / all households, and days to the RSVP deadline ("po
terminie" once past; nothing when no deadline is set).

### To-do: generated items

Each row: icon, sentence with the count, link. Hidden when its count is 0.

| item                                   | condition                                              | link                                  |
|----------------------------------------|--------------------------------------------------------|---------------------------------------|
| Households without an answer           | `status` `notOpened` or `opened` (the list's "awaiting") | `/admin/zaproszenia?status=awaiting` |
| Guestbook entries waiting for approval | pending entries > 0                                    | `/admin/ksiega-gosci` (pending view)  |
| Song requests waiting for approval     | pending requests > 0                                   | `/admin/muzyka` (pending view)        |
| Unanswered notes                       | open notes > 0                                         | `#notes` anchor on the page           |
| Photos that failed processing          | failed photos > 0                                      | `/admin/zdjecia` (failed view)        |
| Hotel needed, no hotel assigned        | `getAdminAccommodation().totals.unassigned` > 0        | `/admin/noclegi`                      |
| Site not marked ready                  | `settings.siteReady` false                             | `/admin/ustawienia`                   |
| Seating not published                  | `seatingVisible` false **and** RSVP deadline passed    | `/admin/stoly`                        |

The "without an answer" row gets an emphasized tone once the deadline is within
7 days or past. Use the admin pages' existing query params for the
pending/failed views where they exist; otherwise link to the page.

When there are no generated items and no open tasks: a short "all done" line.

### To-do: own tasks

- Open tasks under the generated items, ordered by due date (none last), then
  creation time. Overdue due dates in a warning tone; "today" / "tomorrow"
  wording for the next two days.
- Row: checkbox (≥ 44px target) to mark done, title, assignee name, due date,
  edit and delete. Edit in place or in a small dialog (builder's call); delete asks
  for confirmation.
- "Add task": title (required), due date (optional), assignee (optional: "both"
  or one of the admins). Inline form.
- Done tasks in a collapsed "Done (n)" section, newest first, with "undo".
- Server Actions (`requireAdmin()`, zod schemas in `src/lib/validation/`):
  create, update, set done / undone, delete. Optimistic UI is optional.

### Not answered

- Households with the "awaiting" status, never-opened first, then by oldest
  `lastOpenedAt`.
- Row: household name, guest names (short), "never opened" or "opened N× · last
  <date>", and phone as a `tel:` link when a guest has one (the point is to call).
  The name links to `/admin/zaproszenia/[id]`.
- Shows up to 8 rows; "all (n)" links to `/admin/zaproszenia?status=awaiting`.
- Empty: "everyone has answered".

### Notes (`id="notes"`)

- Open notes, newest first (by `notes_updated_at`): household name, date, the
  full note text (preserve line breaks, no HTML), "Mark handled" button, link to
  the invitation.
- Collapsed "Handled (n)" with the same rows and an "Unmark" button.
- Server Actions: mark / unmark handled by invitation id (`requireAdmin()`, zod
  uuid).
- Empty: "no questions from guests".

### Hotel (`id="hotel"`)

- From `getAdminAccommodation()`: households with `needs && !declined` (the
  loader's "needing" set), by name. Row: household name, `people`, `nights`
  (formatted with the helpers in `src/lib/accommodation-nights.ts`; a
  "no nights picked" badge for the `noNights` issue), the assigned place's name
  (looked up in `places`) or a "no hotel assigned" warning badge (`unassigned`
  issue), and a small "default, not answered yet" hint when `source === "preset"`.
- Heading totals: `totals.householdsNeeding` households, `totals.peopleNeeding`
  people.
- Rows and the section heading link to `/admin/noclegi`, where hotels are
  assigned (the invitation page is not where this is fixed).

### Caterer figures (smaller, last)

- Per event: attending guests split adults / children, declined, pending.
- Diets of guests attending at least one event, by `diet` value (Polish labels
  from existing copy).
- Allergies: guest name + allergy text, for attending guests with non-empty
  allergies.
- High chairs: count among attending children.
- Muted, compact typography; must stay readable on a phone.

## Server

- Page: `src/app/admin/(panel)/page.tsx` (`requireAdmin()`, loader, sections as
  Server Components; client components only for the task list interactions and
  collapsibles).
- Actions: `src/app/admin/(panel)/actions.ts` (or per-feature files; builder's
  call), each calling `requireAdmin()` and parsing input with zod, then
  `revalidatePath("/admin")`.
- `saveRsvp`: add the note-change reset described above.
- Copy: `pl.admin.dashboard` in `src/content/pl.ts`, including Polish plural
  forms for counts (follow how other admin pages pluralize).

## Calls made (for the user to check)

- **Household notes only**: per-guest notes are never written by guests, so they
  are ignored.
- **"Handled" as a timestamp** reset by `saveRsvp` when the note text changes,
  rather than storing a copy of the handled text (avoids duplicating personal
  data that a later RODO purge would also have to clear).
- **`notes_updated_at` column** for the note's own date, because the logistics
  row's `updated_at` changes on every RSVP autosave (backfilled from `updated_at`).
- **Task user columns are uuid**, matching `admin_users.id`.
- **`due_on` as a `date` column**: a due day is a calendar day, not an instant.
  This is a deliberate exception to "dates stored as `timestamptz`".
- **Assignee optional**, null meaning "both of us"; no reminders, no categories.
- **Extra generated items** beyond what was discussed: failed photos, hotel
  without an assigned hotel, site not ready, seating not published (only after the
  RSVP deadline).
- **Not-answered list capped at 8** with a link to the filtered invitations list.

## Left to the builder

- Exact component split and file names; exact extension shape of
  `listInvitations()` (keep the invitations page unaffected).
- Edit-in-place vs. dialog for tasks; optimistic updates or not.
- Exact Polish copy and icons (lucide, consistent with the admin sidebar).
- Which existing query params to use for pending/failed views on the guestbook,
  music and photos admin pages.
