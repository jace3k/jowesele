# Table Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On `/admin/stoly`, an SVG floor plan where admins place round or rectangular tables, snap rectangles together into a single logical table, and seat guests on specific chairs.

**Architecture:** Pure geometry and grouping logic lives in one dependency-free module (`src/lib/seating/geometry.ts`) that both the client and the Server Actions use. Server Actions own every mutation: they recompute the groups globally after each layout change, unseat guests whose chair disappeared, and return the whole fresh plan, which is small. The client is a single stateful planner. It applies changes optimistically, then replaces its state with the server's plan.

**Tech Stack:** Next 16 (Server Actions, `params` as Promises), Drizzle + postgres.js, zod 4, React 19, Tailwind and shadcn/ui, sonner toasts. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-table-planner-design.md`

## Global Constraints

- No automated tests in the repo (project rule). Verify with `pnpm lint && pnpm typecheck`, throwaway scripts in the session scratchpad (never committed), `pnpm admin:shot /admin/stoly`, and manual checks in the running `pnpm dev`.
- All UI strings are Polish and go in `src/content/pl.ts` under `pl.admin.tables`. Code, comments and commits are English.
- Every Server Action calls `requireAdmin()` first and validates its input with zod schemas from `src/lib/validation/seating.ts`.
- Tap targets are ≥ 44px (`min-h-11` on HTML controls). AA contrast in light and dark themes.
- `geometry.ts` imports nothing (no `@/`, no `next/*`, no `server-only`) and uses only erasable TS syntax (no `enum`, no parameter properties), so `node file.ts` can run it directly.
- Commit to `main` after each task: a small imperative message ending with the `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` line. Run `pnpm lint && pnpm typecheck` before every commit.
- Values from the spec: round chairs 2–16; rect chairs per long side 1–12; rotation 0 or 90; grid 0.5 units; snap threshold 0.4 units; new tables are named "Stół {n}" with the next free number; a split part is named "{name} ({k})".

## Review Focus

1. **A join hides an occupied chair:** the guest returns to the list and a toast names them. Covered in Task 3 Step 4 (scenario B).
2. **A drop overlaps another piece, including a round table's bounding square:** the server rejects it with `overlap`, the client reverts, and nothing changes in the DB. Covered in Task 3 Step 4 (scenario C).
3. **Dropping a list guest onto an occupied chair:** the occupant is bumped to the list. Dropping a seated guest onto an occupied chair swaps the two, and the unique (`piece_id`, `seat`) constraint must not fire mid-swap. Covered in Task 3 Step 4 (scenario D).
4. **Deleting the middle piece of three:** the two ends become separate tables, and the second one gets the suffix name. Covered in Task 1 Step 2 (`reconcile` case 3) and Task 3 Step 4 (scenario E).
5. **Lowering a rect's seat count while a guest sits on a removed chair (`a7` when seats becomes 5):** the guest is unseated. Covered in Task 3 Step 4 (scenario F).

---

### Task 1: Geometry and grouping module

**Files:**
- Create: `src/lib/seating/geometry.ts`

**Interfaces:**
- Produces (all exported from `geometry.ts`):
  - `type Shape = "round" | "rect"`
  - `type Piece = { id: string; tableId: string; shape: Shape; x: number; y: number; rotation: 0 | 90; seats: number; endSeats: boolean }`
  - `type Chair = { pieceId: string; seat: string; x: number; y: number; hidden: boolean }`
  - `const GRID = 0.5`, `const SNAP = 0.4`, `const CHAIR_OFFSET = 0.35`
  - `footprint(p: Piece): { left: number; top: number; right: number; bottom: number }`: rect is `seats × 1` (axes swapped at rotation 90). Round uses its bounding square, with radius `max(0.5, seats / (2π) − CHAIR_OFFSET)`.
  - `seatKeys(p: Piece): string[]`: round `r0…r{n-1}`. Rect `a0…a{n-1}` (top side at rotation 0), then `b0…b{n-1}` (bottom), then `l` and `r` when `endSeats`.
  - `chairsOf(p: Piece, all: Piece[]): Chair[]`
  - `touching(a: Piece, b: Piece): boolean`: both rect, one edge flush (|Δ| < 1e-6), and the perpendicular overlap is > 0.01.
  - `overlaps(a: Piece, b: Piece): boolean`: the footprint interiors intersect with area > 1e-6.
  - `snapPosition(p: Piece, others: Piece[]): { x: number; y: number; joinsPieceId: string | null }`
  - `type Reconciled = { tableOf: Map<string, string>; newTables: { key: string; fromTableId: string }[]; emptyTableIds: string[] }`. A `tableOf` value is an existing table id or a `newTables[].key` (`"new:0"`, `"new:1"`…).
  - `reconcile(pieces: Piece[], tableIds: string[]): Reconciled`
  - `displayNumbers(tablePieces: Piece[], all: Piece[]): Map<string, number>`: key `${pieceId}:${seat}`, numbered 1…n over the visible chairs.

- [ ] **Step 1: Implement the module**

Algorithms that the signatures don't settle:
- **Chair position:** the anchor is the midpoint of the chair's slot on the piece edge. Rect side slots are at `left + i + 0.5` along the long axis. End chairs sit at the centre of the short edge. Round chairs sit at angle `−π/2 + 2πi/n` on the circle. The chair centre is the anchor pushed outward by `CHAIR_OFFSET`. Rotation 90 maps side A to the right side and B to the left. Pick any consistent mapping and document it in a comment.
- **Hidden:** move the anchor 0.05 outward. The chair is hidden if that point lies strictly inside the footprint of another rect piece with the same `tableId`.
- **snapPosition:** start from the position rounded to `GRID`. For each other rect piece and each of the 4 opposite-edge pairs whose distance is < `SNAP` and whose perpendicular overlap is > 0, take the smallest distance and snap flush. Then, if either end along the shared edge is within `SNAP` of the other piece's matching end, align it. Return `joinsPieceId` for the piece snapped to. Round pieces never snap.
- **reconcile:** connected components over `touching` (every round piece is its own component). For each component, pick the table id that holds the most of its pieces (ties go to the earliest id in `tableIds`, which callers order by table number). A table id may be claimed by only one component: its largest. A component with no free id gets a `newTables` entry whose `fromTableId` is the table most of its pieces came from. `emptyTableIds` lists ids left with no pieces.
- **displayNumbers:** sort visible chairs by angle around the centroid of the table's pieces. Start at the top (−π/2) and go clockwise, with screen y pointing down.

- [ ] **Step 2: Verify with a scratch script (not committed)**

Write `<scratchpad>/geom-check.ts`. It imports `/home/jacek/Projects/jowesele/src/lib/seating/geometry.ts` by absolute path and asserts with `node:assert`:
- `seatKeys` of a rect with seats 4 and `endSeats` true is `["a0","a1","a2","a3","b0","b1","b2","b3","l","r"]`.
- Two rects (seats 3, rotation 0, same table) at x 0 and x 3, both at y 0, are `touching`, and each has its facing end chair `hidden` (`r` on the left one, `l` on the right one). Side chairs are not hidden.
- `reconcile` case 1: two touching rects on tables T1 and T2 → both map to one of the two, and the other is in `emptyTableIds`.
- `reconcile` case 2: two rects 2 units apart on the same table T1 → one keeps T1, the other maps to `"new:0"` with `fromTableId` T1.
- `reconcile` case 3: three rects in a row on T1, the middle one removed → one keeps T1, and one maps to `"new:0"`.
- `overlaps` is true for a round piece (seats 8) at (0,0) and a rect at (0.5,0). It is false for two rects that only touch.
- `snapPosition` of a rect at x 3.3 next to a rect at x 0 (both seats 3) returns x 3 and a non-null `joinsPieceId`. At x 3.5 it returns x 3.5 and null.
- `displayNumbers` for one rect (seats 2, ends) returns the numbers 1–6 with no duplicates.

Run: `node <scratchpad>/geom-check.ts`. Expected: no output, exit 0.

- [ ] **Step 3: Lint, typecheck, commit** (`feat(seating): geometry and grouping helpers`)

---

### Task 2: Schema, migration, validation, loader

**Files:**
- Modify: `src/db/schema/enums.ts` (add `tableShape = pgEnum("table_shape", ["round","rect"])`)
- Modify: `src/db/schema/seating.ts`
- Modify: `src/db/schema/relations.ts:94-111`
- Create: `src/db/migrations/0006_table_planner.sql` (generated) plus its `meta/`
- Create: `src/lib/text.ts` (move `foldText` here; `src/lib/admin/invitations.ts` re-exports it so existing imports keep working)
- Create: `src/lib/validation/seating.ts`
- Create: `src/lib/admin/seating.ts`

**Interfaces:**
- Consumes: `Piece`, `Shape` from Task 1.
- Produces:
  - Tables: `tables` (drop `capacity`), `tablePieces` (columns as in the spec; `x` and `y` are `real`, `rotation` is a smallint with CHECK `in (0,90)`, `seats` is a smallint, `endSeats` is a boolean with default false), and `seatAssignments` (`guestId` PK, `pieceId` FK cascade, `seat` text, unique `seat_assignments_piece_seat_uq` on (`pieceId`, `seat`)). Relations: tables→pieces, pieces→seats, seat→guest/piece.
  - `validation/seating.ts`: `addPieceSchema {shape, x, y}`, `movePieceSchema {pieceId, x, y, rotation}`, `updatePieceSchema {pieceId, seats, endSeats}` (with a refine on seats: round 2–16, rect 1–12; it needs the shape, so include `shape` in the input and check it against the DB), `pieceIdSchema {pieceId}`, `updateTableSchema {tableId, name: trimmed 1–40, number: int 1–999 | null, notes: ≤500 | null}`, `assignSeatSchema {guestId, pieceId, seat: /^(r|a|b)\d{1,2}$|^[lr]$/}`, `unassignSeatSchema {guestId}`. Coordinates are finite numbers within −200…200.
  - `admin/seating.ts` (`import "server-only"`): `type SeatingPlan = { tables: { id: string; name: string; number: number | null; notes: string | null }[]; pieces: Piece[]; seats: { guestId: string; pieceId: string; seat: string }[]; guests: { id: string; invitationId: string; invitationName: string; firstName: string; lastName: string; status: GuestStatus }[] }` and `loadSeatingPlan(db: DbOrTx = db): Promise<SeatingPlan>`. Tables are ordered by number (nulls last), then name. `guests` excludes anyone whose `guestStatus` is `"declined"`, unless they're seated. The ordering is invitation `displayName`, then the guest's `sortOrder`. Reuse `guestStatus` from `src/lib/admin/invitations.ts`.

- [ ] **Step 1: Edit the schema files and relations as above.**
- [ ] **Step 2: Run `pnpm db:generate --name table_planner`, then `pnpm db:migrate`.** Expected: a new `0006_*.sql` that creates `table_shape` and `table_pieces`, alters `seat_assignments` (drops `table_id`, adds `piece_id` and `seat`) and drops `tables.capacity`. If drizzle-kit asks about renaming, answer "create column" (not rename).
- [ ] **Step 3: Write the validation schemas, `src/lib/text.ts` and `loadSeatingPlan`.**
- [ ] **Step 4: Lint and typecheck.** Expected: clean. Then run `psql`/`pnpm db:studio` and confirm `table_pieces` exists.
- [ ] **Step 5: Commit** (`feat(seating): table pieces schema and plan loader`), including the migration files.

---

### Task 3: Server Actions

**Files:**
- Create: `src/app/admin/(panel)/stoly/actions.ts`

**Interfaces:**
- Consumes: Task 1's `reconcile`, `chairsOf`, `overlaps`, `snapPosition`, `seatKeys`; Task 2's schemas and `loadSeatingPlan`.
- Produces:
  - `type SeatingResult = { ok: true; plan: SeatingPlan; unseated: string[] } | { ok: false; error: "invalid" | "overlap" | "notFound" }`. `unseated` holds the full names of guests who lost a chair.
  - `addPiece(input) / movePiece(input) / updatePiece(input) / deletePiece(input) / updateTable(input) / assignSeat(input) / unassignSeat(input): Promise<SeatingResult>`

- [ ] **Step 1: Write a private `applyLayout(tx, nextPieces: Piece[]): Promise<string[]>` helper** that every layout action (add, move, update, delete) runs inside its transaction. It:
  1. Calls `reconcile(nextPieces, tableIdsOrderedByNumber)`.
  2. Inserts the `newTables` rows (name `${from.name} (${k})`, where k is the lowest suffix ≥ 2 not already used; number null).
  3. Updates `table_pieces.table_id` for every piece whose table changed.
  4. Deletes `emptyTableIds`.
  5. Deletes the assignments whose (`pieceId`, `seat`) is not a visible chair under `chairsOf`.
  6. Returns those guests' names.

  Before calling it, `addPiece` and `movePiece` take the client's coordinates, run `snapPosition` against the other pieces, and reject with `overlap` if the snapped piece `overlaps` any other piece. `updatePiece` (seat count change) and rotation changes in `movePiece` run the same overlap check. `addPiece` creates a new table "Stół {n}" (n = max number + 1) with defaults round 8 seats or rect 3 seats and ends false, placed at the given point after the overlap check. If that spot overlaps, it nudges right by 1 unit up to 20 times.
- [ ] **Step 2: Write `assignSeat`.** In one transaction: check that the chair exists and is visible, and that the guest exists. Let `prev` be the guest's current assignment and `occ` the chair's occupant. Delete both rows first, then insert the guest on the chair, and, if `occ` and `prev` both exist and `occ` isn't the guest, insert `occ` on `prev`'s chair (swap). If `prev` doesn't exist, `occ` goes to the list. `unseated` lists `occ` only when bumped. `unassignSeat` deletes the row.
- [ ] **Step 3: Write `updateTable`**, and `revalidatePath("/admin/stoly")` in each action. Every action starts with `await requireAdmin()` and `safeParse`.
- [ ] **Step 4: Verify through the dev server.** First seed a few pieces with temporary buttons from Task 4, or run these checks after Task 4 lands. Each check is confirmed in the DB (`pnpm db:studio`):
  - A: add two rects and move one flush against the other → one table, and the end chairs disappear.
  - B: seat a guest on rect 1's end chair `r`, then join → the guest is unassigned and `unseated` contains their name.
  - C: move a rect onto a round table → `overlap`, and the row is unchanged.
  - D: list guest onto an occupied chair → the occupant is unassigned. Seated guest X onto seated guest Y's chair → the two have swapped, with no constraint error.
  - E: three rects in a row, delete the middle one → two tables, and the second is named "Stół N (2)".
  - F: a guest on `a2` of a rect with seats 3, seats lowered to 2 → the guest is unassigned.
- [ ] **Step 5: Lint, typecheck, commit** (`feat(seating): server actions for layout and seats`)

---

### Task 4: Planner UI

**Files:**
- Modify: `src/app/admin/(panel)/stoly/page.tsx` (`AdminPage` with stats in `description`, `loadSeatingPlan()`, renders `<SeatingPlanner initialPlan={plan} />`, page also calls `requireAdmin()`)
- Modify: `src/content/pl.ts` (add `pl.admin.tables`: description, addRound, addRect, unseated, search, attending, pending, declinedWarning, seatedStats `(seated, total) => string`, chairsStats, tableName, tableNumber, notes, seats, endSeats, rotate, deletePiece, deleteConfirm, unseat, zoomIn, zoomOut, fit, overlapError, saveError, unseatedToast `(names: string[]) => string`, emptyPlan)
- Create: `src/components/admin/seating/seating-planner.tsx` (`"use client"`; owns `plan`, `selection: {kind:"piece"; id} | {kind:"chair"; pieceId; seat} | {kind:"guest"; id} | null`, `pendingGuestId` for tap-to-seat; `run(action, optimistic)` applies the optimistic plan, awaits, then sets `res.plan` or reverts and toasts)
- Create: `src/components/admin/seating/plan-canvas.tsx` (SVG viewBox in plan units, pan and zoom state, piece drag with live `snapPosition` preview and a join highlight on `joinsPieceId`, chairs as `<g data-piece data-seat>` with initials and a `<title>` holding the full name, keyboard: arrows nudge by `GRID`, Delete, Esc)
- Create: `src/components/admin/seating/guest-list.tsx` (unseated guests grouped by invitation, search via `foldText` from `@/lib/text`, status badge, pointerdown starts a guest drag)
- Create: `src/components/admin/seating/use-guest-drag.ts` (document-level pointermove/up. On up, `document.elementFromPoint` → closest `[data-seat]` → `assignSeat`. Dropping a seated guest outside the canvas → `unassignSeat`. A small floating label follows the pointer.)
- Create: `src/components/admin/seating/selection-panel.tsx` (piece or table form: name, number, notes saved on blur through `updateTable`; seats, endSeats, rotate and delete with an AlertDialog. Chair: guest name and "unseat".)

**Interfaces:**
- Consumes: `SeatingPlan`, the Task 3 actions, `SeatingResult`, and the Task 1 helpers for rendering (`chairsOf`, `footprint`, `displayNumbers`, `snapPosition`).

- [ ] **Step 1: Write the page and `pl.ts` strings.**
- [ ] **Step 2: Write the planner, canvas, list, drag hook and selection panel.** Visual direction: follow the existing admin frame (`Frame`/`FramePanel`). Tables are muted fills with the number large and the name small. Empty chairs are outlined. Occupied chairs are filled in the primary colour with initials. A declined-but-seated guest's chair gets the warning colour. A chair rendered at 100% zoom is ≥ 44px.
- [ ] **Step 3: Manual check in `pnpm dev`.** Run the six scenarios from Task 3 Step 4 through the UI. Also check tap-to-seat (click a guest, then an empty chair), pan, zoom, fit, that a reload keeps everything, and that the toast names the unseated guests.
- [ ] **Step 4: Screenshots.** Run `pnpm admin:shot --themes light,dark --sizes 1440x900,390x844 /admin/stoly` and inspect `.impeccable/review/shots/` for contrast, overflow and readable chair labels. Fix any issues.
- [ ] **Step 5: Lint, typecheck, format, commit** (`feat(admin): visual table planner on /admin/stoly`)
