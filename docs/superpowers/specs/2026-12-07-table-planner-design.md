# Table planner (`/admin/stoly`): design

## Intent

The couple plans the reception seating visually. They lay out the venue's
tables on a floor plan, push rectangular tables together into long, U, T or L
shapes, and put each guest on a specific chair, so they control who sits next
to whom. Today `/admin/stoly` is a placeholder.

## Goals

- A floor-plan canvas where tables can be added, moved, rotated, edited and
  deleted.
- Two table shapes: **round** (N chairs around it) and **rectangular** (chairs
  per long side, plus 0 or 1 chair at each end).
- **Joining:** drag a rectangle against another rectangle's edge and it snaps
  on. The connected pieces form one logical table with one name and number.
  Chairs on the touching edges disappear.
- **Chair-level seating:** drag a guest from the "unseated" list onto a chair,
  or tap a guest and then tap a chair. Move guests between chairs, swap them,
  or send them back to the list.
- Everything autosaves. Reloading shows exactly the same plan.

## Non-goals (possible follow-ups)

- The guest-facing `/stol` page (it stays a placeholder; `settings.seatingVisible`
  will control it later).
- Room objects such as the dance floor, DJ or walls. Rotations other than 0°
  and 90°. Undo history. Printing or exporting the plan.
- Real-time sync between the two admins (last write wins).
- A full mobile editing experience. The planner targets desktop or tablet; on a
  phone it renders and stays usable through tap-to-seat, but no layout work is
  done for that size.

## Anti-goals

- A guest silently losing their chair. Whenever a change removes an occupied
  chair (joining, shrinking or deleting a table), the affected guests go back
  to the unseated list and a toast names them.
- Seat numbering that moves people around when an unrelated table changes.

## Constraints (from the project)

- Admin only: `requireAdmin()` in the page and in every Server Action. Every
  mutation is validated with zod (`src/lib/validation/seating.ts`).
- Polish UI strings live in `src/content/pl.ts`. Tap targets are at least 44px
  (chairs are drawn larger than that at 100% zoom, and the toolbar uses
  `min-h-11`). AA contrast in light and dark themes.
- No new runtime dependency. Drag and drop is hand-rolled with pointer events
  on SVG.
- Schema changes go through `pnpm db:generate --name table-planner` and a
  committed migration.

## Approaches considered

1. **Snap-together pieces (chosen).** Each physical table is a piece. Joined
   pieces form one logical table, and chairs on shared edges are removed. This
   supports U, T and L shapes, which matches how venues combine standard
   tables.
2. **Stretchable long table.** A rectangle with an adjustable chair count and
   no joining. Simpler, but straight lines only, and a U shape would become
   three unrelated tables.

For the drag mechanics we chose hand-rolled SVG pointer events over dnd-kit
(DOM-oriented, awkward with SVG chair targets) and over a canvas library
(extra dependency, worse accessibility).

## Data model

`tables` stays the **logical table** (name, number, notes). `capacity` is
dropped because it is derived from the pieces' chairs.

New `table_pieces`, one row per physical table:

| column      | type                         | notes                                     |
|-------------|------------------------------|-------------------------------------------|
| id          | uuid pk                      |                                           |
| table_id    | uuid → tables, cascade       | the group it belongs to                   |
| shape       | enum `round` / `rect`        |                                           |
| x, y        | real                         | centre, in plan units (1 unit = 1 chair pitch) |
| rotation    | smallint, 0 or 90            | rect only                                 |
| seats       | smallint                     | round: chairs around it (2–16); rect: chairs per long side (1–12) |
| end_seats   | boolean                      | rect: one chair at each short end          |
| timestamps  |                              |                                           |

`seat_assignments` is reworked. The PK stays `guest_id`, and `table_id` is
replaced by:

- `piece_id` uuid → table_pieces, cascade
- `seat` text: a stable seat key. Round: `r{i}`. Rect: `a{i}` (side A),
  `b{i}` (side B), `l` and `r` (ends).
- A unique constraint on (`piece_id`, `seat`): one guest per chair.

Seat keys belong to the piece, so joining other pieces never renumbers anyone.
Display numbers (1…n, clockwise around the group's outline) are computed for
display only and never stored.

The plan has no existing data (the seed truncates `tables` and inserts none),
so the migration can drop and recreate columns freely.

## Geometry rules

- Plan units: a rect piece is `seats` units long and 1 unit deep. A round
  piece's diameter grows with `seats`. The canvas grid is 0.5 units, and
  dragging snaps to it.
- **Snap and join:** when a dragged rect piece ends with one of its edges
  flush against, and overlapping, an edge of another rect piece (within a snap
  threshold of about 0.4 units), it snaps flush. On drop it joins that piece's
  table. If the dragged piece was the only piece of its old table, that table
  is deleted. Round pieces never join.
- **Hidden chairs:** a chair is hidden when its position falls inside or on
  the touching edge of another piece in the same group. A hidden chair cannot
  hold a guest. When a join hides an occupied chair, that guest is unseated
  (see anti-goals).
- **Detach:** dragging a piece away so it no longer touches its group moves it
  to a new table, named after the old one with a suffix (e.g. "Stół 3 (2)"). If
  the remaining pieces split into disconnected parts, each part becomes its own
  table in the same way. Connectivity is computed server-side on every move.
- Pieces may not overlap except when touching edges. A drop that overlaps
  reverts to the previous position.

## Screen

```
┌ Stoły ───────────────────────────────── [+ Okrągły] [+ Prostokątny] ┐
│ ┌ Bez miejsca (23) ┐ ┌ plan ─────────────────────────────────────┐ │
│ │ 🔍 szukaj         │ │      ○○○          ┌─┬─┬─┬─┬─┬─┐            │ │
│ │ Kowalscy          │ │    ○ (1) ○        │ Stół 2 (para młoda)    │ │
│ │  • Anna  ✓        │ │      ○○○          └─┴─┴─┴─┴─┴─┘            │ │
│ │  • Jan   ?        │ │   ┌──────┬──────┬──────┐                  │ │
│ │ Nowakowie         │ │   │ Stół 3 (U-shape)    │   [− 100% +]     │ │
│ │  • …              │ │   └──────┴──────┴──────┘                  │ │
│ └───────────────────┘ └───────────────────────────────────────────┘ │
│  Selected: Stół 3 · 18/20 miejsc · [nazwa] [nr] [krzesła] [⟳] [🗑]  │
└──────────────────────────────────────────────────────────────────────┘
```

- **Left: unseated guests**, grouped by invitation so households stay
  together. Search uses the existing `foldText`. Each guest shows their RSVP
  state (attending / pending). Guests who declined every event are hidden. A
  seated guest who later declines stays on their chair, drawn with a warning
  style.
- **Canvas:** SVG with pan (drag empty space), zoom (buttons, plus
  Ctrl/⌘+wheel) and fit-to-content. Each table shows its number and name.
  Chairs show the guest's initials, with the full name in a tooltip or
  selection panel. Empty chairs are outlined.
- **Selection panel** (bottom, or a side sheet): for a selected table, edit its
  name, number, notes and per-piece seat count and end chairs, and rotate or
  delete pieces. For a selected chair, show the guest and an "Usuń z miejsca"
  action.
- **Interactions:** dragging a piece moves it, with snap preview and a join
  highlight. Dragging a guest onto a chair seats them. Dropping onto an
  occupied chair swaps the two guests (or bumps the occupant to the list when
  the dragged guest came from the list). Dragging a seated guest off the plan
  unseats them. Tap-to-seat: select a guest in the list, then click an empty
  chair. Keyboard: arrow keys nudge the selected piece, Delete removes it, and
  Esc clears the selection.
- Header stats: seated/total guests, and chairs used/available.

## Server

- `src/lib/admin/seating.ts`: `loadSeatingPlan()` returns tables, pieces,
  assignments and the seatable guests. It also holds the pure geometry helpers
  (chair positions, hidden chairs, connectivity), shared by client and server.
  This module must not import `next/*` or `server-only`, because the client
  needs it.
- `src/app/admin/(panel)/stoly/actions.ts`: Server Actions `addPiece`,
  `movePiece` (handles snap, join, detach and unseat in one transaction),
  `updatePiece`, `deletePiece`, `updateTable`, `assignSeat` (seat, move or
  swap), and `unassignSeat`. Each one calls `requireAdmin()`, validates with
  zod, and returns the fresh plan (or a diff) plus the names of any unseated
  guests for the toast.
- The client applies changes optimistically and reconciles with the returned
  plan. On error it reverts and shows a toast.

## Left to the builder

- Exact visual styling, chair and table dimensions, colours and the snap
  threshold (follow the existing admin design language; use `pnpm admin:shot`
  for checks).
- How the selection panel is laid out on narrow screens.
- Whether actions return the whole plan or a diff (the plan is small, so the
  whole plan is fine).
- Default names for new tables ("Stół {n}" with the next free number).
