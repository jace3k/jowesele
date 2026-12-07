"use client";

import { Maximize, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import type { SeatingGuest, SeatingPlan } from "@/lib/admin/seating";
import {
  chairsOf,
  displayNumbers,
  footprint,
  GRID,
  roundRadius,
  snapPosition,
  type Piece,
} from "@/lib/seating/geometry";
import { fullName } from "./guest-list";

const t = pl.admin.tables;

export type Selection =
  | { kind: "piece"; id: string }
  | { kind: "chair"; pieceId: string; seat: string }
  | { kind: "guest"; id: string }
  | null;

/** px per plan unit at 100%: a chair (0.72 units) is ~46px, above 44px. */
export const BASE_SCALE = 64;
const MIN_SCALE = 20;
const MAX_SCALE = 140;
const CHAIR_R = 0.36;

type View = { cx: number; cy: number; scale: number };
type PieceDrag = {
  pieceId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origin: { x: number; y: number };
  raw: { x: number; y: number };
  snapped: { x: number; y: number };
  joinsPieceId: string | null;
  moved: boolean;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const initials = (g: SeatingGuest) =>
  (g.firstName[0] ?? "") + (g.lastName[0] ?? "");

export function PlanCanvas({
  plan,
  selection,
  picking,
  centerRef,
  onSelect,
  onMovePiece,
  onChairActivate,
  onGuestPointerDown,
  onDeleteRequest,
}: {
  plan: SeatingPlan;
  selection: Selection;
  /** A guest is picked for tap-to-seat: empty chairs invite a click. */
  picking: boolean;
  /** Written with the plan point at the view centre (where new tables go). */
  centerRef: React.RefObject<{ x: number; y: number }>;
  onSelect: (s: Selection) => void;
  /** Raw drop position; the caller snaps (the server snaps again). */
  onMovePiece: (
    pieceId: string,
    x: number,
    y: number,
    rotation: 0 | 90,
  ) => void;
  onChairActivate: (pieceId: string, seat: string) => void;
  onGuestPointerDown: (
    e: React.PointerEvent,
    guestId: string,
    label: string,
    onClick: () => void,
  ) => void;
  onDeleteRequest: (pieceId: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 560 });
  const [view, setView] = useState<View>({ cx: 0, cy: 0, scale: BASE_SCALE });
  const [drag, setDrag] = useState<PieceDrag | null>(null);
  const pan = useRef<{
    pointerId: number;
    x: number;
    y: number;
    view: View;
  } | null>(null);
  const [panning, setPanning] = useState(false);
  const fitted = useRef(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry!.contentRect;
      setSize({ w: Math.max(1, r.width), h: Math.max(1, r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    if (plan.pieces.length === 0) {
      setView({ cx: 0, cy: 0, scale: BASE_SCALE });
      return;
    }
    const fs = plan.pieces.map(footprint);
    const m = 1.2;
    const left = Math.min(...fs.map((f) => f.left)) - m;
    const right = Math.max(...fs.map((f) => f.right)) + m;
    const top = Math.min(...fs.map((f) => f.top)) - m;
    // Extra room below for the zoom controls.
    const bottom = Math.max(...fs.map((f) => f.bottom)) + m + 0.8;
    setView({
      cx: (left + right) / 2,
      cy: (top + bottom) / 2,
      scale: clamp(
        Math.min(size.w / (right - left), size.h / (bottom - top)),
        MIN_SCALE,
        BASE_SCALE,
      ),
    });
  }, [plan.pieces, size]);

  useEffect(() => {
    centerRef.current = { x: view.cx, y: view.cy };
  }, [centerRef, view.cx, view.cy]);

  // Fit once the real size is known.
  useEffect(() => {
    if (fitted.current || size.w === 800) return;
    fitted.current = true;
    fit();
  }, [fit, size]);

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      setView((v) => {
        const scale = clamp(v.scale * factor, MIN_SCALE, MAX_SCALE);
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect || clientX === undefined || clientY === undefined)
          return { ...v, scale };
        // Keep the point under the cursor fixed.
        const ox = clientX - rect.left - size.w / 2;
        const oy = clientY - rect.top - size.h / 2;
        return {
          scale,
          cx: v.cx + ox / v.scale - ox / scale,
          cy: v.cy + oy / v.scale - oy / scale,
        };
      });
    },
    [size],
  );

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Pieces as rendered: the dragged one at its snapped preview position,
  // joined to the table it would snap onto.
  const pieces = useMemo(() => {
    if (!drag) return plan.pieces;
    const target = drag.joinsPieceId
      ? plan.pieces.find((p) => p.id === drag.joinsPieceId)
      : null;
    return plan.pieces.map((p) =>
      p.id === drag.pieceId
        ? {
            ...p,
            ...drag.snapped,
            tableId: target?.tableId ?? p.tableId,
          }
        : p,
    );
  }, [plan.pieces, drag]);

  const guestById = useMemo(
    () => new Map(plan.guests.map((g) => [g.id, g])),
    [plan.guests],
  );
  const occupant = useMemo(
    () =>
      new Map(
        plan.seats.map((s) => [
          `${s.pieceId}:${s.seat}`,
          guestById.get(s.guestId),
        ]),
      ),
    [plan.seats, guestById],
  );
  const byTable = useMemo(() => {
    const map = new Map<string, Piece[]>();
    for (const p of pieces)
      map.set(p.tableId, [...(map.get(p.tableId) ?? []), p]);
    return map;
  }, [pieces]);
  const numbers = useMemo(() => {
    const all = new Map<string, number>();
    for (const group of byTable.values())
      for (const [k, n] of displayNumbers(group, pieces)) all.set(k, n);
    return all;
  }, [byTable, pieces]);

  const selectedPiece =
    selection?.kind === "piece"
      ? plan.pieces.find((p) => p.id === selection.id)
      : null;
  const selectedTableId = selectedPiece?.tableId ?? null;

  // --- background pan --------------------------------------------------------
  const onBgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    svgRef.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    pan.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, view };
    setPanning(true);
  };
  const onBgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = pan.current;
    if (!p || p.pointerId !== e.pointerId) return;
    setView({
      ...p.view,
      cx: p.view.cx - (e.clientX - p.x) / p.view.scale,
      cy: p.view.cy - (e.clientY - p.y) / p.view.scale,
    });
  };
  const onBgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = pan.current;
    if (!p || p.pointerId !== e.pointerId) return;
    pan.current = null;
    setPanning(false);
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) onSelect(null);
  };

  // --- piece drag ------------------------------------------------------------
  const onPiecePointerDown = (e: React.PointerEvent<SVGGElement>, p: Piece) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    svgRef.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({
      pieceId: p.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origin: { x: p.x, y: p.y },
      raw: { x: p.x, y: p.y },
      snapped: { x: p.x, y: p.y },
      joinsPieceId: null,
      moved: false,
    });
  };
  const onPiecePointerMove = (e: React.PointerEvent<SVGGElement>, p: Piece) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    const raw = {
      x: drag.origin.x + dx / view.scale,
      y: drag.origin.y + dy / view.scale,
    };
    const others = plan.pieces.filter((o) => o.id !== p.id);
    const snap = snapPosition({ ...p, ...raw }, others);
    setDrag({
      ...drag,
      moved: true,
      raw,
      snapped: { x: snap.x, y: snap.y },
      joinsPieceId: snap.joinsPieceId,
    });
  };
  const onPiecePointerUp = (e: React.PointerEvent<SVGGElement>, p: Piece) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    setDrag(null);
    if (drag.moved) onMovePiece(p.id, drag.raw.x, drag.raw.y, p.rotation);
    else onSelect({ kind: "piece", id: p.id });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onSelect(null);
      return;
    }
    if (!selectedPiece) return;
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-GRID, 0],
      ArrowRight: [GRID, 0],
      ArrowUp: [0, -GRID],
      ArrowDown: [0, GRID],
    };
    const d = step[e.key];
    if (d) {
      e.preventDefault();
      onMovePiece(
        selectedPiece.id,
        selectedPiece.x + d[0],
        selectedPiece.y + d[1],
        selectedPiece.rotation,
      );
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onDeleteRequest(selectedPiece.id);
    }
  };

  const vw = size.w / view.scale;
  const vh = size.h / view.scale;
  const gridStep = view.scale < 36 ? 2 : 1;

  return (
    <div
      ref={wrapRef}
      data-plan-canvas
      className="relative h-[70vh] min-h-[420px] overflow-hidden rounded-[inherit] bg-background"
    >
      <svg
        ref={svgRef}
        role="application"
        aria-label={t.planLabel}
        tabIndex={0}
        width={size.w}
        height={size.h}
        viewBox={`${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`}
        className={cn(
          "block touch-none outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          panning ? "cursor-grabbing" : "cursor-grab",
        )}
        onPointerDown={onBgPointerDown}
        onPointerMove={onBgPointerMove}
        onPointerUp={onBgPointerUp}
        onPointerCancel={() => {
          pan.current = null;
          setPanning(false);
        }}
        onKeyDown={onKeyDown}
      >
        <defs>
          <pattern
            id="plan-grid"
            width={gridStep}
            height={gridStep}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={0}
              cy={0}
              r={1.2 / view.scale}
              className="fill-muted-foreground/40"
            />
          </pattern>
        </defs>
        <rect
          x={view.cx - vw / 2}
          y={view.cy - vh / 2}
          width={vw}
          height={vh}
          fill="url(#plan-grid)"
        />

        {pieces.map((p) => {
          const f = footprint(p);
          const inSelectedTable = p.tableId === selectedTableId;
          const isSelected = selectedPiece?.id === p.id;
          const isJoinTarget =
            drag?.joinsPieceId != null &&
            (p.id === drag.joinsPieceId || p.id === drag.pieceId);
          const cls = cn(
            "fill-muted stroke-border transition-[stroke]",
            inSelectedTable && "stroke-primary/60",
            isSelected && "stroke-primary",
            isJoinTarget && "stroke-primary",
          );
          return (
            <g
              key={p.id}
              role="button"
              aria-label={labelOf(plan, p)}
              className={cn(
                "cursor-move",
                drag?.pieceId === p.id && drag.moved && "opacity-90",
              )}
              onPointerDown={(e) => onPiecePointerDown(e, p)}
              onPointerMove={(e) => onPiecePointerMove(e, p)}
              onPointerUp={(e) => onPiecePointerUp(e, p)}
              onPointerCancel={() => setDrag(null)}
            >
              {p.shape === "round" ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={roundRadius(p.seats)}
                  className={cls}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={isJoinTarget ? "6 4" : undefined}
                />
              ) : (
                <rect
                  x={f.left}
                  y={f.top}
                  width={f.right - f.left}
                  height={f.bottom - f.top}
                  rx={0.06}
                  className={cls}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={isJoinTarget ? "6 4" : undefined}
                />
              )}
            </g>
          );
        })}

        {[...byTable.entries()].map(([tableId, group]) => {
          const table = plan.tables.find((x) => x.id === tableId);
          if (!table) return null;
          const cx = group.reduce((s, p) => s + p.x, 0) / group.length;
          const cy = group.reduce((s, p) => s + p.y, 0) / group.length;
          const name =
            table.name.length > 18 ? `${table.name.slice(0, 17)}…` : table.name;
          return (
            <g key={tableId} className="pointer-events-none">
              {table.number != null && (
                <text
                  x={cx}
                  y={cy - 0.04}
                  textAnchor="middle"
                  className="fill-foreground font-semibold"
                  fontSize={0.42}
                >
                  {table.number}
                </text>
              )}
              <text
                x={cx}
                y={table.number != null ? cy + 0.3 : cy + 0.08}
                textAnchor="middle"
                className="fill-muted-foreground"
                fontSize={0.22}
              >
                {name}
              </text>
            </g>
          );
        })}

        {pieces.flatMap((p) =>
          chairsOf(p, pieces)
            .filter((c) => !c.hidden)
            .map((c) => {
              const key = `${c.pieceId}:${c.seat}`;
              const guest = occupant.get(key);
              const n = numbers.get(key) ?? 0;
              const selected =
                selection?.kind === "chair" &&
                selection.pieceId === c.pieceId &&
                selection.seat === c.seat;
              const declined = guest?.status === "declined";
              const label = t.chairLabel(n, guest ? fullName(guest) : null);
              return (
                <g
                  key={key}
                  data-piece-id={c.pieceId}
                  data-seat={c.seat}
                  role="button"
                  aria-label={label}
                  className={cn(
                    "group/chair",
                    guest
                      ? "cursor-grab"
                      : picking
                        ? "cursor-copy"
                        : "cursor-pointer",
                  )}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (guest) {
                      onGuestPointerDown(e, guest.id, fullName(guest), () =>
                        onChairActivate(c.pieceId, c.seat),
                      );
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!guest) onChairActivate(c.pieceId, c.seat);
                  }}
                >
                  <title>{label}</title>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={CHAIR_R}
                    strokeWidth={selected ? 3 : 1.5}
                    vectorEffect="non-scaling-stroke"
                    className={cn(
                      "transition-colors",
                      !guest &&
                        "fill-card stroke-muted-foreground/70 group-hover/chair:fill-primary/15 group-hover/chair:stroke-primary",
                      guest &&
                        !declined &&
                        "fill-primary stroke-primary group-hover/chair:fill-primary/85",
                      declined && "fill-warning-soft stroke-warning",
                      picking && !guest && "stroke-primary",
                      selected && "stroke-ring",
                    )}
                  />
                  <text
                    x={c.x}
                    y={c.y}
                    dy="0.35em"
                    textAnchor="middle"
                    fontSize={guest ? 0.26 : 0.22}
                    className={cn(
                      "pointer-events-none font-medium",
                      !guest && "fill-muted-foreground",
                      guest && !declined && "fill-primary-foreground",
                      declined && "fill-foreground",
                    )}
                  >
                    {guest ? initials(guest) : n}
                  </text>
                </g>
              );
            }),
        )}
      </svg>

      {plan.pieces.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-muted-foreground">
          {t.emptyPlan}
        </p>
      )}

      <div className="absolute right-3 bottom-3 flex gap-1 rounded-lg border bg-card/90 p-1 shadow-sm backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t.zoomOut}
          onClick={() => zoomAt(1 / 1.25)}
        >
          <Minus aria-hidden />
        </Button>
        <span className="flex min-w-12 items-center justify-center text-sm text-muted-foreground tabular-nums">
          {Math.round((view.scale / BASE_SCALE) * 100)}%
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t.zoomIn}
          onClick={() => zoomAt(1.25)}
        >
          <Plus aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t.fit}
          onClick={fit}
        >
          <Maximize aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function labelOf(plan: SeatingPlan, p: Piece): string {
  const table = plan.tables.find((x) => x.id === p.tableId);
  return table ? t.tableLabel(table.number, table.name) : t.table;
}
