import { cn } from "cn";
import {
  chairsOf,
  displayNumbers,
  footprint,
  roundRadius,
  type Piece,
} from "@/lib/seating/geometry";
import type { GuestSeatingTable } from "@/lib/seating/guest-view";

const CHAIR_R = 0.36;
const PAD = 0.5;

/**
 * Static, server-rendered floor plan for guests. `focus` crops to those tables
 * and numbers every chair; otherwise the whole hall is drawn with table
 * numbers. `yours` holds the household's chair keys (`${pieceId}:${seat}`).
 */
export function FloorPlan({
  pieces,
  tables,
  yours,
  focus,
  label,
  className,
}: {
  pieces: Piece[];
  tables: GuestSeatingTable[];
  yours: Set<string>;
  focus?: Set<string>;
  label: string;
  className?: string;
}) {
  if (pieces.length === 0) return null;
  const chairs = pieces.flatMap((p) =>
    chairsOf(p, pieces).filter((c) => !c.hidden),
  );
  const pieceById = new Map(pieces.map((p) => [p.id, p]));
  const yourTables = new Set(
    [...yours].map((k) => pieceById.get(k.split(":")[0]!)?.tableId),
  );

  // Fit the view box around the pieces in scope and their chairs.
  const inScope = (tableId: string) => !focus || focus.has(tableId);
  const boxes = [
    ...pieces.filter((p) => inScope(p.tableId)).map(footprint),
    ...chairs
      .filter((c) => inScope(pieceById.get(c.pieceId)!.tableId))
      .map((c) => ({
        left: c.x - CHAIR_R,
        top: c.y - CHAIR_R,
        right: c.x + CHAIR_R,
        bottom: c.y + CHAIR_R,
      })),
  ];
  const left = Math.min(...boxes.map((b) => b.left)) - PAD;
  const top = Math.min(...boxes.map((b) => b.top)) - PAD;
  const width = Math.max(...boxes.map((b) => b.right)) + PAD - left;
  const height = Math.max(...boxes.map((b) => b.bottom)) + PAD - top;

  const byTable = Map.groupBy(pieces, (p) => p.tableId);
  const numbers = new Map<string, number>();
  if (focus) {
    for (const id of focus) {
      for (const [k, n] of displayNumbers(byTable.get(id) ?? [], pieces)) {
        numbers.set(k, n);
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${left} ${top} ${width} ${height}`}
      className={cn("block h-auto w-full font-sans", className)}
    >
      {pieces.map((p) => {
        const f = footprint(p);
        const mine = yourTables.has(p.tableId);
        const cls = mine
          ? "fill-dwor-gold-soft stroke-dwor-gold"
          : "fill-dwor-cream stroke-dwor-moss/50";
        return p.shape === "round" ? (
          <circle
            key={p.id}
            cx={p.x}
            cy={p.y}
            r={roundRadius(p.seats)}
            className={cls}
            strokeWidth={mine ? 2.5 : 1.5}
            vectorEffect="non-scaling-stroke"
          />
        ) : (
          <rect
            key={p.id}
            x={f.left}
            y={f.top}
            width={f.right - f.left}
            height={f.bottom - f.top}
            rx={0.08}
            className={cls}
            strokeWidth={mine ? 2.5 : 1.5}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}

      {chairs.map((c) => {
        const key = `${c.pieceId}:${c.seat}`;
        const mine = yours.has(key);
        const n = numbers.get(key);
        return (
          <g key={key}>
            <circle
              cx={c.x}
              cy={c.y}
              r={CHAIR_R}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              className={
                mine
                  ? "fill-dwor-forest stroke-dwor-forest"
                  : "fill-white stroke-dwor-moss/50"
              }
            />
            {n != null && (
              <text
                x={c.x}
                y={c.y}
                dy="0.35em"
                textAnchor="middle"
                fontSize={0.34}
                className={cn(
                  "font-semibold",
                  mine ? "fill-dwor-cream" : "fill-dwor-ink/70",
                )}
              >
                {n}
              </text>
            )}
          </g>
        );
      })}

      {[...byTable].map(([tableId, group]) => {
        const table = tables.find((x) => x.id === tableId);
        if (!table) return null;
        const cx = group.reduce((s, p) => s + p.x, 0) / group.length;
        const cy = group.reduce((s, p) => s + p.y, 0) / group.length;
        const text =
          table.number != null
            ? String(table.number)
            : table.name.length > 14
              ? `${table.name.slice(0, 13)}…`
              : table.name;
        return (
          <text
            key={tableId}
            x={cx}
            y={cy}
            dy="0.35em"
            textAnchor="middle"
            fontSize={table.number != null ? 0.6 : 0.3}
            className="fill-dwor-ink font-semibold"
          >
            {text}
          </text>
        );
      })}
    </svg>
  );
}
