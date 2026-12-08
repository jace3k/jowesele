# Admin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/admin` placeholder with a dashboard: a to-do list (generated items + the couple's own tasks), households without an answer, guest notes with a "handled" mark, hotel needs, and compact caterer figures.

**Architecture:** One server loader `getDashboard()` in `src/lib/admin/dashboard.ts` reuses `listInvitations()` / `invitationTotals()` (RSVP figures, identical to `/admin/zaproszenia`) and `getAdminAccommodation()` (hotel figures, identical to `/admin/noclegi`), plus a few `count(*)` queries. New columns `invitation_logistics.notes_handled_at` / `notes_updated_at` and a new `admin_tasks` table. Mutations are Server Actions in `src/app/admin/(panel)/actions.ts`; sections are Server Components, with client components only for the task list and note buttons.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Drizzle + postgres.js, zod, shadcn/ui, Tailwind, lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-08-admin-dashboard-design.md`

## Global Constraints

- **No automated tests by design** (CLAUDE.md): don't add any. Each task is verified with `pnpm lint && pnpm typecheck` plus the manual / screenshot checks it names.
- Work in the worktree `.claude/worktrees/admin-dashboard` (branch `worktree-admin-dashboard`); commit after each task, small imperative English messages ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- All UI strings Polish, in `src/content/pl.ts` under `pl.admin.dashboard`; counts use `plural()` from `src/lib/plural.ts`. Identifiers/comments English.
- `requireAdmin()` first in the page and every Server Action; every mutation parsed with zod schemas from `src/lib/validation/dashboard.ts`.
- Instants stored as `timestamptz`, shown via `src/lib/dates.ts` (`formatDate`, `formatDateTime`). Task due dates are a `date` column (`mode: "string"`, `YYYY-MM-DD`), compared with `daysUntil()` and shown with `formatIsoDay()`.
- RSVP numbers must equal `/admin/zaproszenia`'s; hotel numbers must equal `/admin/noclegi`'s. Reuse their loaders; don't re-derive.
- Mobile-first, tap targets `min-h-11`, WCAG AA in both admin themes.
- No new runtime dependency.
- Visual checks: `pnpm admin:shot --themes light,dark --sizes 1440x900,390x844 /admin` (needs `pnpm dev`), PNGs in `.impeccable/review/shots/`.

## Review Focus

1. **A handled note the guest edits again** must come back as open; re-saving the RSVP with the *same* note text must not reopen it; clearing the note removes it from both lists. → Task 1 manual check.
2. **No RSVP deadline set, or deadline already past**: header shows no countdown / "po terminie", the "awaiting" to-do still shows, the seating item appears only after the deadline. → Task 3 manual check via `/admin/ustawienia`.
3. **Empty data** (no invitations, no tasks, no notes): every section shows its empty line, no `NaN`, no empty frames. → Task 3 and Task 5 check against an empty DB.
4. **Long or multi-line note text, `<`/`&` characters**: wraps at 390px, keeps line breaks, rendered as text. → Task 1 seeds such a note; Task 4 screenshot.
5. **Due date "today" in Warsaw late in the evening (UTC already the next day)** shows "dziś", not "jutro"/overdue. → Task 5 uses `daysUntil()` (Warsaw calendar); manual check by setting a task due today.

---

### Task 1: Schema, migration, note change tracking, seed

**Files:**
- Modify: `src/db/schema/invitations.ts` (`invitationLogistics`)
- Modify: `src/db/schema/system.ts` (add `adminTasks`), `src/db/schema/relations.ts`
- Create: `src/db/migrations/<generated>_admin-dashboard.sql`
- Modify: `src/app/(guest)/actions.ts` (`saveRsvp`, logistics upsert ~line 228–259)
- Modify: `src/db/seed.ts`

**Interfaces:**
- Produces: `invitationLogistics.notesHandledAt` (`tstz("notes_handled_at")`, nullable), `invitationLogistics.notesUpdatedAt` (`tstz("notes_updated_at")`, nullable).
- Produces: `adminTasks` table `admin_tasks`: `id: id()`, `title: text not null`, `dueOn: date("due_on", { mode: "string" })` nullable, `assigneeId: uuid → adminUsers.id on delete set null` nullable, `doneAt: tstz("done_at")` nullable, `createdBy: uuid → adminUsers.id on delete set null` nullable, `...timestamps`; index `admin_tasks_done_due_idx` on `(doneAt, dueOn)`. Relations: `adminTasks.assignee` → `adminUsers` (one).

- [ ] **Step 1: Worktree DB.** Per the worktree-setup memory: `CREATE DATABASE wesele_dashboard` in the dev Postgres, copy the main checkout's `.env` into the worktree, point `DATABASE_URL` at the new DB, set the dev port + `APP_URL` (e.g. `:3005`). Run `pnpm db:migrate`, then recreate the visual-check admin (command in CLAUDE.md, password from `.env.dev-admin`, copy that file too).
- [ ] **Step 2:** Edit the schema files per the Interfaces block.
- [ ] **Step 3:** `pnpm db:generate --name admin-dashboard`. Before applying, append the backfill to the generated SQL: `UPDATE invitation_logistics SET notes_updated_at = updated_at WHERE coalesce(btrim(notes), '') <> '';`
- [ ] **Step 4:** `pnpm db:migrate`. Expected: applies cleanly.
- [ ] **Step 5: `saveRsvp` change detection.** Compute `noteChanged = (logisticsRow.notes ?? "").trim() !== (stored?.notes ?? "").trim()`. When true, add `notesUpdatedAt: now, notesHandledAt: null` to both the insert values and the `onConflictDoUpdate.set`; when false, leave both columns untouched.
- [ ] **Step 6: Seed.** Add `admin_tasks` to the `TRUNCATE` list. Give three households notes (one long multi-line note containing `<` and `&`, one with `notesHandledAt` set), and insert three tasks: one overdue, one due today (`warsawIsoDay(new Date())`), one done. Leave `assigneeId` null (admin accounts are kept across seeds, ids unknown).
- [ ] **Step 7:** `pnpm db:seed`, then `pnpm lint && pnpm typecheck`. Expected: both pass.
- [ ] **Step 8: Manual check (Review Focus 1).** With `pnpm dev`, open a seeded guest link whose note is handled; save the note with new text → in `pnpm db:studio` `notes_handled_at` is null and `notes_updated_at` is fresh. Change only a diet → both columns unchanged. Clear the note → `notes` empty.
- [ ] **Step 9: Commit** — `git commit -m "Add admin task table and note tracking columns"`.

---

### Task 2: Dashboard data loader

**Files:**
- Modify: `src/lib/admin/invitations.ts` (`listInvitations`)
- Create: `src/lib/admin/dashboard.ts`

**Interfaces:**
- Consumes: Task 1 columns and `adminTasks`; `invitationTotals`, `listEvents`, `guestStatus` from `src/lib/admin/invitations.ts`; `getAdminAccommodation`, `AdminAccommodation` from `src/lib/admin/accommodation.ts`.
- Produces (`listInvitations` row, added fields only; existing fields unchanged):
  - `phone: string | null` — first guest's `phoneE164`
  - `householdNote: string | null` (trimmed, null when empty), `notesHandledAt: Date | null`, `notesUpdatedAt: Date | null`
  - `guestDetails: { name: string; isChild: boolean; diet: Diet; allergies: string | null; needsHighChair: boolean; statusByEvent: Record<string, GuestStatus> }[]` (`Diet` = `(typeof diet.enumValues)[number]`; missing preferences → `"standard"`, null, false)
- Produces (`src/lib/admin/dashboard.ts`, `import "server-only"`):

```ts
export type GeneratedTodoKey =
  | "awaiting" | "guestbook" | "songs" | "notes"
  | "photos" | "hotel" | "siteReady" | "seating";
export type GeneratedTodo = { key: GeneratedTodoKey; count: number; href: string; urgent: boolean };
export type AwaitingRow = { id: string; displayName: string; guestNames: string[];
  openCount: number; lastOpenedAt: Date | null; phone: string | null };
export type NoteRow = { invitationId: string; displayName: string; text: string;
  writtenAt: Date | null; handledAt: Date | null };
export type CateringSummary = {
  events: { id: string; name: string; adults: number; children: number; declined: number; pending: number }[];
  diets: Record<Diet, number>;              // guests attending ≥ 1 event
  allergies: { name: string; text: string }[];
  highChairs: number;                       // attending children with needsHighChair
};
export type AdminTask = { id: string; title: string; dueOn: string | null;
  assigneeId: string | null; assigneeName: string | null; doneAt: Date | null };
export type DashboardData = {
  totals: ReturnType<typeof invitationTotals>;
  deadline: { at: Date | null; daysLeft: number | null }; // daysLeft = daysUntil(warsawIsoDay(at))
  awaiting: { rows: AwaitingRow[]; count: number };        // rows capped at 8
  notes: { open: NoteRow[]; handled: NoteRow[] };          // newest writtenAt first
  hotel: { households: AdminAccommodation["households"];   // needs && !declined, by name
           places: AdminAccommodation["places"]; totals: AdminAccommodation["totals"] };
  catering: CateringSummary;
  todos: GeneratedTodo[];                                  // only count > 0 (flags count as 1)
  tasks: { open: AdminTask[]; done: AdminTask[] };
  admins: { id: string; name: string }[];
};
export async function getDashboard(now?: Date): Promise<DashboardData>;
export function generatedTodos(input: { awaiting: number; guestbookPending: number;
  songsPending: number; openNotes: number; photosFailed: number; hotelUnassigned: number;
  siteReady: boolean; seatingVisible: boolean; daysLeft: number | null }): GeneratedTodo[];
```

- [ ] **Step 1:** Extend `listInvitations()` query (`guests.with.preferences`, `rsvps` with `eventId`, `logistics` with `notes`, `notesHandledAt`, `notesUpdatedAt`) and map the new fields.
- [ ] **Step 2:** Implement `generatedTodos()` with this table (order = display order):

| key | count | href | urgent |
|---|---|---|---|
| awaiting | awaiting | `/admin/zaproszenia?status=awaiting` | `daysLeft !== null && daysLeft <= 7` |
| guestbook | guestbookPending | `/admin/ksiega-gosci?status=pending` | false |
| songs | songsPending | `/admin/muzyka?status=pending` | false |
| notes | openNotes | `#notes` | false |
| photos | photosFailed | `/admin/zdjecia?status=issues` | false |
| hotel | hotelUnassigned | `/admin/noclegi` | false |
| siteReady | `siteReady ? 0 : 1` | `/admin/ustawienia` | false |
| seating | `!seatingVisible && daysLeft !== null && daysLeft < 0 ? 1 : 0` | `/admin/stoly` | false |

- [ ] **Step 3:** Implement `getDashboard()`: `Promise.all` over `listInvitations()`, `listEvents()`, `getAdminAccommodation()`, settings (`rsvpDeadline`, `siteReady`, `seatingVisible`), the three counts (`guestbook_entries.status='pending'`, `song_requests.status='pending'`, `photos.status='failed'`), `admin_users` (id, name, by name), `admin_tasks` with assignee. Awaiting = rows with status `notOpened`/`opened`, `notOpened` first then oldest `lastOpenedAt`. Open tasks: `dueOn` asc nulls last, then `createdAt`; done: `doneAt` desc.
- [ ] **Step 4:** `pnpm lint && pnpm typecheck`. Expected: pass. Screenshot `/admin/zaproszenia` (1440x900, light): stat row values unchanged from before the change (compare with main's dev server or numbers noted before Step 1).
- [ ] **Step 5: Commit** — `git commit -m "Add dashboard data loader"`.

---

### Task 3: Page, header, generated to-dos, not answered, hotel, caterer

**Files:**
- Modify: `src/app/admin/(panel)/page.tsx`
- Create: `src/components/admin/dashboard/` — `dashboard-header.tsx`, `generated-todos.tsx`, `awaiting-list.tsx`, `hotel-list.tsx`, `catering-summary.tsx` (Server Components)
- Modify: `src/content/pl.ts` (`pl.admin.dashboard`)

**Interfaces:**
- Consumes: `getDashboard`, `DashboardData` (Task 2).
- Produces: page layout with slots `<section id="todo">` (own tasks mount here in Task 5) and `<section id="notes">` (Task 4). Each component takes its slice of `DashboardData` as props.

- [ ] **Step 1:** Page: `await requireAdmin()`, `getDashboard()`, `AdminPage` with title `pl.admin.nav.dashboard`. Layout per spec "Screen": mobile one column; `lg`: to-do full width, awaiting + notes in a 2-column grid, hotel full width, caterer last. Build on `Frame`/`FramePanel`, `IconTile`, `Badge`, `Button` like `/admin/zaproszenia`.
- [ ] **Step 2:** Header: "`responded`/`invitations` gospodarstw odpowiedziało" + "N dni do terminu" / "termin dziś" / "po terminie" / nothing when no deadline.
- [ ] **Step 3:** Generated to-dos: one row per `GeneratedTodo` (icon, Polish sentence with plural count, whole row a link ≥ 44px tall); `urgent` → warning tone. If no todos and no open tasks: "Wszystko zrobione" line.
- [ ] **Step 4:** Awaiting list: rows per spec ("nie otworzyli" vs "otwarte N× · ostatnio <formatDateTime>"; `tel:` link when `phone`), name links to `/admin/zaproszenia/[id]`; footer "Wszystkie (count)" → `/admin/zaproszenia?status=awaiting` when `count > rows.length`; empty: "Wszyscy odpowiedzieli".
- [ ] **Step 5:** Hotel list `id="hotel"`: heading with `householdsNeeding` / `peopleNeeding`; row: name, people, nights (format with `src/lib/accommodation-nights.ts` helpers, same as `/admin/noclegi`), place name from `places` or "brak noclegu" warning badge (`unassigned` issue), "brak nocy" badge (`noNights`), "domyślnie, bez odpowiedzi" hint for `source === "preset"`; rows link to `/admin/noclegi`. Empty: "Nikt nie potrzebuje noclegu".
- [ ] **Step 6:** Caterer summary: compact muted section; per event "N obecnych (dorośli / dzieci) · odmowy · bez odpowiedzi", diets with existing Polish diet labels from `pl.ts`, allergies list, high chairs count.
- [ ] **Step 7:** `pnpm lint && pnpm typecheck`; screenshots `/admin` in light/dark at both sizes. Expected: sections render with seeded data, no horizontal scroll at 390px.
- [ ] **Step 8: Manual check (Review Focus 2, 3).** In `/admin/ustawienia` clear the RSVP deadline → no countdown, no seating item; set it to yesterday → "po terminie", awaiting row urgent, seating item visible. Point the dev server briefly at an empty migrated DB (`CREATE DATABASE wesele_dashboard_empty`, migrate, admin:create) → empty lines everywhere, no `NaN`; switch back.
- [ ] **Step 9: Commit** — `git commit -m "Build admin dashboard overview sections"`.

---

### Task 4: Notes with "handled" mark

**Files:**
- Create: `src/lib/validation/dashboard.ts`
- Create: `src/app/admin/(panel)/actions.ts`
- Create: `src/components/admin/dashboard/notes-list.tsx` (server) + `note-handled-button.tsx` (client)
- Modify: `src/app/admin/(panel)/page.tsx`, `src/content/pl.ts`

**Interfaces:**
- Consumes: `NoteRow`, `DashboardData.notes` (Task 2).
- Produces: `noteHandledSchema = z.object({ invitationId: z.uuid(), handled: z.boolean() })`; Server Action `setNoteHandled(input: unknown): Promise<{ ok: boolean }>` — sets `notesHandledAt` to `new Date()` or `null` on the invitation's logistics row, then `revalidatePath("/admin")`.

- [ ] **Step 1:** Write the schema and the action (`"use server"`, `requireAdmin()` first, `safeParse` → `{ ok: false }` on failure).
- [ ] **Step 2:** Notes list in `<section id="notes">`: open notes (household name → `/admin/zaproszenia/[id]`, `formatDate(writtenAt)`, text in `whitespace-pre-wrap break-words`, "Załatwione" button), then a native `<details>` "Załatwione (n)" with "Przywróć" buttons. Button uses `useTransition`, disabled while pending, toast (sonner) on failure. Empty: "Brak pytań od gości".
- [ ] **Step 3:** `pnpm lint && pnpm typecheck`; screenshot `/admin` 390x844 light/dark. Expected: long seeded note wraps, line breaks kept, `<`/`&` shown literally (Review Focus 4).
- [ ] **Step 4: Manual check.** Mark a note handled → moves to the collapsed list and the "notes" to-do count drops; restore → back.
- [ ] **Step 5: Commit** — `git commit -m "Add guest notes with handled mark to dashboard"`.

---

### Task 5: The couple's own tasks

**Files:**
- Modify: `src/lib/validation/dashboard.ts`, `src/app/admin/(panel)/actions.ts`
- Create: `src/components/admin/dashboard/task-list.tsx` (client), `task-form.tsx` (client)
- Modify: `src/app/admin/(panel)/page.tsx`, `src/content/pl.ts`

**Interfaces:**
- Consumes: `AdminTask`, `DashboardData.tasks`, `DashboardData.admins` (Task 2).
- Produces:
  - `taskInputSchema = z.object({ title: z.string().trim().min(1).max(200), dueOn: z.iso.date().nullable(), assigneeId: z.uuid().nullable() })`
  - `taskIdSchema = z.uuid()`; `taskUpdateSchema = taskInputSchema.extend({ id: taskIdSchema })`
  - Server Actions, each `requireAdmin()` + `safeParse` + `revalidatePath("/admin")`, returning `{ ok: boolean; errors?: Record<string, string> }` (use `fieldErrors` from `src/lib/validation/invitation-admin.ts` like the guestbook actions): `createTask(input: unknown)` (sets `createdBy` to the session admin id), `updateTask(input: unknown)`, `setTaskDone(id: unknown, done: unknown)`, `deleteTask(id: unknown)`. Unknown `assigneeId` (FK violation) → `{ ok: false }`, not a 500.

- [ ] **Step 1:** Add schemas and actions.
- [ ] **Step 2:** Task list inside `<section id="todo">`, below the generated items: row = `Checkbox` (wrapped in a ≥ 44px label) → `setTaskDone`, title, assignee name (none → nothing shown, means both), due label from `daysUntil(dueOn)`: `<0` "po terminie · <formatIsoDay>" (warning tone), `0` "dziś", `1` "jutro", else `formatIsoDay`. Edit (dialog or inline, implementer's call) and delete (`AlertDialog` confirm).
- [ ] **Step 3:** "Dodaj zadanie" inline form: title `Input`, date `Input type="date"`, assignee `Select` ("Oboje" = null, then admins). Field errors under inputs. Done tasks in `<details>` "Zrobione (n)" with "Cofnij".
- [ ] **Step 4:** `pnpm lint && pnpm typecheck`; screenshots `/admin` light/dark at both sizes.
- [ ] **Step 5: Manual check (Review Focus 3, 5).** Add, edit, assign, tick, undo, delete a task; submit an empty title → inline error, nothing saved. A task due today shows "dziś". With all tasks done and no generated items (empty DB from Task 3) → "Wszystko zrobione".
- [ ] **Step 6: Commit** — `git commit -m "Add the couple's own tasks to the dashboard"`.

---

### Task 6: Docs and final check

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1:** Replace the outdated "skeleton" paragraph (line ~11) with one sentence saying the feature set is built and remaining work is marked with `TODO(<area>)`. Add a short "Dashboard" subsection under Architecture: `/admin` loader `src/lib/admin/dashboard.ts` reuses `listInvitations()` (RSVP) and `getAdminAccommodation()` (hotel) so numbers match those pages; `notes_handled_at` is reset by `saveRsvp` when the note text changes; `admin_tasks` holds the couple's own tasks (`due_on` is a `date`).
- [ ] **Step 2:** `pnpm lint && pnpm typecheck && pnpm build`. Expected: all pass.
- [ ] **Step 3: Commit** — `git commit -m "Document the admin dashboard"`.
