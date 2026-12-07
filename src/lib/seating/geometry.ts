/**
 * Pure floor-plan geometry for the table planner, shared by the client canvas
 * and the Server Actions. Dependency-free on purpose (no `@/`, no `next/*`).
 *
 * Plan units: 1 unit = one chair pitch. A piece's `x`/`y` is its centre;
 * screen y grows downward.
 *
 * Seat keys belong to the piece, so joining other pieces never renames them:
 * - round: `r0…r{n-1}`, clockwise from the top;
 * - rect, rotation 0 (long axis horizontal): `a{i}` top side, `b{i}` bottom
 *   side (both left to right), `l` left end, `r` right end;
 * - rect, rotation 90 (long axis vertical): `a{i}` right side, `b{i}` left
 *   side (both top to bottom), `l` top end, `r` bottom end.
 */

export type Shape = "round" | "rect";

export type Piece = {
  id: string;
  tableId: string;
  shape: Shape;
  x: number;
  y: number;
  rotation: 0 | 90;
  /** round: chairs around it; rect: chairs per long side. */
  seats: number;
  /** rect: one chair at each short end. */
  endSeats: boolean;
};

export type Chair = {
  pieceId: string;
  seat: string;
  x: number;
  y: number;
  /** Covered by another piece of the same table: cannot hold a guest. */
  hidden: boolean;
};

export type Rect = { left: number; top: number; right: number; bottom: number };

export const GRID = 0.5;
export const SNAP = 0.4;
export const CHAIR_OFFSET = 0.35;
/** Depth of a rectangular piece. */
export const RECT_DEPTH = 1;

export const SEAT_LIMITS = {
  round: { min: 2, max: 16 },
  rect: { min: 1, max: 12 },
} as const;

const EPS = 1e-6;

export function roundRadius(seats: number): number {
  return Math.max(0.5, seats / (2 * Math.PI) - CHAIR_OFFSET);
}

export function footprint(p: Piece): Rect {
  if (p.shape === "round") {
    const r = roundRadius(p.seats);
    return { left: p.x - r, top: p.y - r, right: p.x + r, bottom: p.y + r };
  }
  const long = p.seats;
  const w = p.rotation === 0 ? long : RECT_DEPTH;
  const h = p.rotation === 0 ? RECT_DEPTH : long;
  return {
    left: p.x - w / 2,
    top: p.y - h / 2,
    right: p.x + w / 2,
    bottom: p.y + h / 2,
  };
}

export function seatKeys(p: Piece): string[] {
  const n = p.seats;
  if (p.shape === "round") return Array.from({ length: n }, (_, i) => `r${i}`);
  const keys = [
    ...Array.from({ length: n }, (_, i) => `a${i}`),
    ...Array.from({ length: n }, (_, i) => `b${i}`),
  ];
  if (p.endSeats) keys.push("l", "r");
  return keys;
}

/** Point on the piece edge where a chair attaches, plus its outward normal. */
function anchorOf(
  p: Piece,
  seat: string,
): { x: number; y: number; nx: number; ny: number } {
  if (p.shape === "round") {
    const i = Number(seat.slice(1));
    const a = -Math.PI / 2 + (2 * Math.PI * i) / p.seats;
    const r = roundRadius(p.seats);
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    return { x: p.x + nx * r, y: p.y + ny * r, nx, ny };
  }
  const f = footprint(p);
  const vertical = p.rotation === 90;
  if (seat === "l" || seat === "r") {
    const sign = seat === "l" ? -1 : 1;
    return vertical
      ? { x: p.x, y: sign < 0 ? f.top : f.bottom, nx: 0, ny: sign }
      : { x: sign < 0 ? f.left : f.right, y: p.y, nx: sign, ny: 0 };
  }
  const i = Number(seat.slice(1));
  const side = seat[0];
  if (vertical) {
    const y = f.top + i + 0.5;
    return side === "a"
      ? { x: f.right, y, nx: 1, ny: 0 }
      : { x: f.left, y, nx: -1, ny: 0 };
  }
  const x = f.left + i + 0.5;
  return side === "a"
    ? { x, y: f.top, nx: 0, ny: -1 }
    : { x, y: f.bottom, nx: 0, ny: 1 };
}

/**
 * The point (just outside a chair's edge) lies in `r`: strictly across the
 * edge normal, inclusively along the edge, so a chair anchored exactly on a
 * neighbour's corner line (offset joins) hides too.
 */
function covers(x: number, y: number, nx: number, r: Rect): boolean {
  const alongX = nx === 0;
  const inX = alongX
    ? x >= r.left - EPS && x <= r.right + EPS
    : x > r.left + EPS && x < r.right - EPS;
  const inY = alongX
    ? y > r.top + EPS && y < r.bottom - EPS
    : y >= r.top - EPS && y <= r.bottom + EPS;
  return inX && inY;
}

export function chairsOf(p: Piece, all: Piece[]): Chair[] {
  const blockers =
    p.shape === "rect"
      ? all
          .filter(
            (o) =>
              o.id !== p.id && o.shape === "rect" && o.tableId === p.tableId,
          )
          .map(footprint)
      : [];
  return seatKeys(p).map((seat) => {
    const a = anchorOf(p, seat);
    const px = a.x + a.nx * 0.05;
    const py = a.y + a.ny * 0.05;
    return {
      pieceId: p.id,
      seat,
      x: a.x + a.nx * CHAIR_OFFSET,
      y: a.y + a.ny * CHAIR_OFFSET,
      hidden: blockers.some((b) => covers(px, py, a.nx, b)),
    };
  });
}

/** Both rect and sharing an edge segment of positive length. */
export function touching(a: Piece, b: Piece): boolean {
  if (a.shape !== "rect" || b.shape !== "rect" || a.id === b.id) return false;
  const fa = footprint(a);
  const fb = footprint(b);
  const vOverlap = Math.min(fa.bottom, fb.bottom) - Math.max(fa.top, fb.top);
  const hOverlap = Math.min(fa.right, fb.right) - Math.max(fa.left, fb.left);
  const vertEdge =
    Math.abs(fa.right - fb.left) < EPS || Math.abs(fb.right - fa.left) < EPS;
  const horizEdge =
    Math.abs(fa.bottom - fb.top) < EPS || Math.abs(fb.bottom - fa.top) < EPS;
  return (vertEdge && vOverlap > 0.01) || (horizEdge && hOverlap > 0.01);
}

/** Footprint interiors intersect (touching edges do not count). */
export function overlaps(a: Piece, b: Piece): boolean {
  if (a.id === b.id) return false;
  const fa = footprint(a);
  const fb = footprint(b);
  const w = Math.min(fa.right, fb.right) - Math.max(fa.left, fb.left);
  const h = Math.min(fa.bottom, fb.bottom) - Math.max(fa.top, fb.top);
  return w > 1e-3 && h > 1e-3;
}

const toGrid = (v: number) => Math.round(v / GRID) * GRID;

/**
 * Where a dragged piece lands. A rect within SNAP of another rect's opposite
 * edge (with perpendicular overlap) snaps flush, and its ends align when
 * close; otherwise the position rounds to the grid.
 */
export function snapPosition(
  p: Piece,
  others: Piece[],
): { x: number; y: number; joinsPieceId: string | null } {
  const grid = { x: toGrid(p.x), y: toGrid(p.y), joinsPieceId: null };
  if (p.shape !== "rect") return grid;
  const fp = footprint(p);
  let best: { axis: "x" | "y"; d: number; o: Piece; fo: Rect } | null = null;
  for (const o of others) {
    if (o.id === p.id || o.shape !== "rect") continue;
    const fo = footprint(o);
    const vOverlap = Math.min(fp.bottom, fo.bottom) - Math.max(fp.top, fo.top);
    const hOverlap = Math.min(fp.right, fo.right) - Math.max(fp.left, fo.left);
    const cands: { axis: "x" | "y"; d: number }[] = [];
    if (vOverlap > 0) {
      cands.push({ axis: "x", d: fo.right - fp.left });
      cands.push({ axis: "x", d: fo.left - fp.right });
    }
    if (hOverlap > 0) {
      cands.push({ axis: "y", d: fo.bottom - fp.top });
      cands.push({ axis: "y", d: fo.top - fp.bottom });
    }
    for (const c of cands) {
      if (Math.abs(c.d) < SNAP && (!best || Math.abs(c.d) < Math.abs(best.d))) {
        best = { ...c, o, fo };
      }
    }
  }
  if (!best) return grid;

  const { fo } = best;
  if (best.axis === "x") {
    const x = p.x + best.d;
    let y = grid.y;
    const h = fp.bottom - fp.top;
    if (Math.abs(fp.top - fo.top) < SNAP) y = fo.top + h / 2;
    else if (Math.abs(fp.bottom - fo.bottom) < SNAP) y = fo.bottom - h / 2;
    return { x, y, joinsPieceId: best.o.id };
  }
  const y = p.y + best.d;
  let x = grid.x;
  const w = fp.right - fp.left;
  if (Math.abs(fp.left - fo.left) < SNAP) x = fo.left + w / 2;
  else if (Math.abs(fp.right - fo.right) < SNAP) x = fo.right - w / 2;
  return { x, y, joinsPieceId: best.o.id };
}

export type Reconciled = {
  /** piece id → existing table id or a `newTables[].key`. */
  tableOf: Map<string, string>;
  newTables: { key: string; fromTableId: string }[];
  emptyTableIds: string[];
};

/**
 * Regroups pieces after a layout change: every connected set of touching
 * pieces is one table. `tableIds` is ordered by preference (table number):
 * remaining ties go to the earlier id.
 */
export function reconcile(
  pieces: Piece[],
  tableIds: string[],
  /** The piece just moved: on a tie, the table it was dropped onto wins. */
  movedPieceId?: string,
): Reconciled {
  const movedFrom = pieces.find((p) => p.id === movedPieceId)?.tableId;
  const rank = new Map(tableIds.map((id, i) => [id, i]));
  const seen = new Set<string>();
  const components: Piece[][] = [];
  for (const start of pieces) {
    if (seen.has(start.id)) continue;
    seen.add(start.id);
    const comp: Piece[] = [];
    const queue = [start];
    while (queue.length) {
      const cur = queue.pop()!;
      comp.push(cur);
      for (const o of pieces) {
        if (!seen.has(o.id) && touching(cur, o)) {
          seen.add(o.id);
          queue.push(o);
        }
      }
    }
    components.push(comp);
  }

  // Larger components claim their table first.
  components.sort((a, b) => b.length - a.length);
  const claimed = new Set<string>();
  const tableOf = new Map<string, string>();
  const newTables: Reconciled["newTables"] = [];
  for (const comp of components) {
    const counts = new Map<string, number>();
    for (const p of comp)
      counts.set(p.tableId, (counts.get(p.tableId) ?? 0) + 1);
    const ordered = [...counts.entries()].sort(
      (a, b) =>
        b[1] - a[1] ||
        Number(a[0] === movedFrom) - Number(b[0] === movedFrom) ||
        (rank.get(a[0]) ?? Infinity) - (rank.get(b[0]) ?? Infinity),
    );
    const free = ordered.find(([id]) => !claimed.has(id));
    let target: string;
    if (free) {
      target = free[0];
      claimed.add(target);
    } else {
      target = `new:${newTables.length}`;
      newTables.push({ key: target, fromTableId: ordered[0]![0] });
    }
    for (const p of comp) tableOf.set(p.id, target);
  }
  return {
    tableOf,
    newTables,
    emptyTableIds: tableIds.filter((id) => !claimed.has(id)),
  };
}

/**
 * Display numbers 1…n for a table's visible chairs, clockwise from the top
 * around the table's centre. Key: `${pieceId}:${seat}`.
 */
export function displayNumbers(
  tablePieces: Piece[],
  all: Piece[],
): Map<string, number> {
  if (tablePieces.length === 0) return new Map();
  const cx = tablePieces.reduce((s, p) => s + p.x, 0) / tablePieces.length;
  const cy = tablePieces.reduce((s, p) => s + p.y, 0) / tablePieces.length;
  const chairs = tablePieces
    .flatMap((p) => chairsOf(p, all))
    .filter((c) => !c.hidden)
    .map((c) => {
      const a = Math.atan2(c.y - cy, c.x - cx) + Math.PI / 2;
      return {
        key: `${c.pieceId}:${c.seat}`,
        angle: (a + 4 * Math.PI) % (2 * Math.PI),
        dist: Math.hypot(c.x - cx, c.y - cy),
      };
    })
    .sort((a, b) => a.angle - b.angle || a.dist - b.dist);
  return new Map(chairs.map((c, i) => [c.key, i + 1]));
}
