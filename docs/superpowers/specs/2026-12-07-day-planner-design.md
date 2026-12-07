# Day planner (`/admin/plan`): design

## Intent

The couple plans the wedding day minute by minute: what happens when, where,
and which helper (DJ, photographer, master of ceremonies, best man, venue
manager…) is responsible. Each helper gets a private link showing the whole
day with their own steps highlighted and the private notes for those steps.
Guests keep seeing a public timeline on `/plan`, fed from the same list, so a
time is never entered twice. Today `/admin/plan` and `/plan` are placeholders.

## Goals

- **One list of steps per event.** Each step has a start time, title, optional
  place, optional public description, optional private note, a "visible to
  guests" toggle, and zero or more assigned helpers.
- **Helpers ("Ekipa").** A contact list: name, role, phone, optional email,
  optional admin-only note. Each helper has a secret link
  `/ekipa/<token>` that can be copied and regenerated (revoking the old one).
- **Helper page.** Read-only. Shows the full timeline of every event in which
  the helper has at least one step. Their own steps are highlighted and show
  the private note. Other steps show time, title, place and public
  description (all public anyway), never their private note. A contact
  block at the bottom lists the couple's numbers (from
  `settings.contact_phones`) plus helpers marked `show_as_contact` (e.g. the
  MC). Phone numbers are `tel:` links.
- **Shift button.** In admin, on any step: "shift this and later steps by N
  minutes" (N may be negative). It moves that step and every later step of the
  same event in one statement. Steps crossing midnight work correctly.
- **Guest `/plan`.** Timeline per event, only events the invitation is in
  (`invitation_events`), only steps with `visible_to_guests = true`. Shows time,
  title, place and public description; never the private note or helpers.

## Non-goals (possible follow-ups)

- Live updates on the day (marking steps done, pushing delays). The plan is
  fixed before the day; delays are handled by phone.
- Vendor finances (prices, deposits, payment tracking).
- Printing or PDF export of the plan.
- Helpers editing anything, or the app emailing/texting helpers their link.
  The couple copies the link and sends it themselves.
- Step durations / end times and conflict detection.
- Real-time sync between the two admins (last write wins).

## Anti-goals

- A private note or helper name leaking to guests, or a private note leaking
  to a helper not assigned to that step. Each audience's query selects only
  the columns that audience may see.
- Guest personal data on the helper page (names, seats, diets): none.
- "00:00 Oczepiny" sorting before "17:30 Obiad".
- A forwarded or leaked helper link that can't be cut off.

## Constraints (from the project)

- Admin pages and every Server Action call `requireAdmin()`. Every mutation is
  validated with zod (`src/lib/validation/schedule.ts`, `crew.ts`).
- Polish UI strings in `src/content/pl.ts`; mobile-first; tap targets
  `min-h-11`; WCAG AA in light and dark.
- Dates are `timestamptz` in UTC, entered and displayed in `Europe/Warsaw` via
  `src/lib/dates.ts`.
- Schema changes via `pnpm db:generate --name day-planner` and a committed
  migration. No new runtime dependency.
- Every page renders dynamically (root layout); the helper page is no
  exception.

## Approaches considered

1. **Extend `schedule_items`, switch to a full timestamp (chosen).** Replace
   `time` with `starts_at timestamptz`, add guest-visibility, place and private
   note columns, add `crew_members` and a join table. Sorting, midnight and
   shifting are plain timestamp arithmetic. The table only holds seed data, so
   dropping `time` loses nothing real.
2. **Extend `schedule_items`, keep clock-only `time`.** Smaller migration, but
   midnight needs a "next day" flag or reliance on `sort_order`, and the shift
   button needs special cases. Rejected.
3. **Separate internal run-of-show table** next to the guest list. Duplicates
   every time in two places, which the couple explicitly wanted to avoid.
   Rejected.

Decisions made with the couple: the purpose is running the day, not only
informing guests; each helper gets their own link; a helper sees the whole day
with their steps highlighted; the plan is fixed, with a shift button; option 1.

## Data model

`schedule_items` (altered):

| column | type | notes |
|---|---|---|
| `starts_at` | timestamptz not null | replaces `time` |
| `title` | text not null | existing |
| `description` | text | existing; public, shown to guests and helpers |
| `location` | text | new; short, e.g. "Sala B", "przed kościołem" |
| `private_note` | text | new; admin + assigned helpers only |
| `visible_to_guests` | boolean not null default true | new |
| `sort_order` | smallint | existing; tiebreaker only for equal `starts_at` |

Index `(event_id, starts_at)` replaces the `event_id` index.

Migration: add `starts_at` nullable, backfill from the event's date in
`Europe/Warsaw` + `time` (rolling to the next day when `time` is earlier than
the event's own start time), set not null, drop `time`. Update `src/db/seed.ts`
(add a step after midnight and a couple of helpers so the feature is visible
after `pnpm db:seed`).

`crew_members` (new):

| column | type | notes |
|---|---|---|
| `id` | uuid pk | |
| `name` | text not null | "Marek" |
| `role` | text not null | free text: "DJ", "Fotograf", "Wodzirej" |
| `phone` | text | shown to other helpers only when `show_as_contact` |
| `email` | text | admin-only |
| `admin_note` | text | admin-only, never on helper pages |
| `show_as_contact` | boolean not null default false | listed in every helper's contact block |
| `token` | text not null unique | `generateToken()`: 22 chars base64url, 128 bits |
| `sort_order` | smallint not null default 0 | |
| timestamps | | |

Regenerating a link replaces `token`; the old URL stops working at once. No
cookie, so no session version is needed.

`schedule_item_crew` (new join): `schedule_item_id` → `schedule_items`
(cascade), `crew_member_id` → `crew_members` (cascade), composite pk, index on
`crew_member_id`. Add Drizzle relations in `relations.ts`.

## Admin: `/admin/plan`

Layout follows existing admin pages (`AdminPage`, tabs like `EventTabs`).
Tabs: one per event (by `events.sort_order`, then `starts_at`), plus **Ekipa**.

Event tab:

```
Przyjęcie · sob 4 wrz                                  [+ Dodaj punkt]
 17:30  Obiad               Sala główna   👁                    [⋯]
 19:55  Pierwszy taniec                   👁  DJ, Fotograf  🔒  [⋯]
 23:30  Zapłacić zespołowi                    Świadek       🔒  [⋯]
 00:00  Oczepiny            (nd 5 wrz)    👁  DJ, Wodzirej      [⋯]
```

- 👁 = visible to guests, 🔒 = has a private note (rendered as lucide icons
  with text labels for screen readers). A step whose date differs from the
  event's start date shows its date.
- Add/edit: time (date defaults to the event's day, editable), title, place,
  public description, private note, guest toggle, helpers (multi-select).
- Row menu: edit, **Przesuń ten i kolejne…** (± minutes), delete (confirm).
- Ordering is by `starts_at`, then `sort_order`; no drag-to-reorder.

Ekipa tab: helpers list (name, role, phone, number of assigned steps), add/
edit/delete, and per helper **Kopiuj link** (reuse `CopyButton`, absolute URL
from `APP_URL`) and **Nowy link** (confirm: the old link stops working).
Deleting a helper removes their assignments (cascade).

Server Actions in `src/app/admin/(panel)/plan/actions.ts`, each starting with
`requireAdmin()` and a zod parse; revalidate `/admin/plan` and `/plan`.
Shift: one `UPDATE … SET starts_at = starts_at + make_interval(mins => $n)
WHERE event_id = $event AND (starts_at, sort_order, id) >= anchor's`, with N
bounded to −720…720 and non-zero.

After UI work: `pnpm admin:shot /admin/plan` (light/dark, desktop/phone).

## Helper page: `/ekipa/[token]`

- `src/app/ekipa/[token]/page.tsx`, outside `(guest)`: no guest layout, nav or
  cookie. Not under `/admin`, so the proxy's admin gate doesn't apply.
- Before any DB lookup: shape check (new `isWellFormedCrewToken`: exactly 22
  base64url chars; `isWellFormedToken` now checks 6-char invitation codes) and
  rate limit by `clientIp()` with a new `crewLookup` limiter (same budget as
  `tokenLookup`). Malformed/unknown token → plain "link nieaktualny" page via
  `notFound()`; over the limit → "spróbuj później" page.
- Data: events where the helper has ≥ 1 step; all steps of those events (time,
  title, place, public description); the helper's assignments; `private_note`
  only for assigned steps; on own steps, the other assigned helpers' name and
  role ("razem z: Ania, Fotograf"); contact block.
- `metadata.robots = { index: false, follow: false }`; meta referrer
  `no-referrer`.
- `public/sw.js`: add `/ekipa/` to never-cached prefixes; bump `VERSION`.
- Phone-first, readable in a dark venue: large time column, AA contrast,
  highlighted own steps.

- Works regardless of `settings.site_ready`: helpers need the plan before
  the guest site launches. (Couple-facing call; noted for review.)

## Event changes move their steps

Steps now store absolute timestamps, so editing an event's `starts_at` in
`/admin/wydarzenia` (`updateEvent` in `wydarzenia/actions.ts`) shifts all of
that event's steps by the same delta, in the same transaction. Moving the
wedding by a day or an hour keeps the plan intact. Changing only `ends_at`
or other fields doesn't touch steps.

## Guest page: `/plan`

Replace the placeholder. Invitation session: events from `invitation_events`.
Table session (shared wedding-day QR): all events (the schedule is not
sensitive). Steps with `visible_to_guests`, ordered by `starts_at`; select
public columns only. Follow the session-check pattern of existing guest pages.

## Left to the builder

- Dialog vs inline editing, component split, Polish copy (in `pl.ts` under
  `admin.plan`, a `crew` section, and `pl.plan` for guest/helper pages).
- Whether tabs use `?tab=` search params for deep links (recommended, like the
  events page).
- Validation limits (title ≤ 120, notes ≤ 2000, phone free text ≤ 30 trimmed).
- Empty states: no events → link to `/admin/wydarzenia/nowe`; no helpers yet.
