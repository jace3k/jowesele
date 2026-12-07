"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type GuestDrag = {
  guestId: string;
  label: string;
  x: number;
  y: number;
};

/** Where a guest drag was released. */
export type GuestDrop =
  | { kind: "chair"; pieceId: string; seat: string }
  | { kind: "canvas" }
  | { kind: "outside" };

const THRESHOLD = 5;

/**
 * Pointer-driven guest dragging from the HTML list or from a chair on the
 * SVG plan. The drop target is found with elementFromPoint, so the list and
 * the plan need no shared drag-and-drop context: chairs carry
 * `data-piece-id`/`data-seat`, the plan root carries `data-plan-canvas`.
 * A press released before moving THRESHOLD px counts as a click.
 */
export function useGuestDrag(
  onDrop: (guestId: string, drop: GuestDrop) => void,
) {
  const [drag, setDrag] = useState<GuestDrag | null>(null);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  const start = useCallback(
    (
      e: React.PointerEvent,
      guestId: string,
      label: string,
      onClick: () => void,
    ) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const sx = e.clientX;
      const sy = e.clientY;
      let active = false;

      const move = (ev: PointerEvent) => {
        if (!active && Math.hypot(ev.clientX - sx, ev.clientY - sy) < THRESHOLD)
          return;
        active = true;
        ev.preventDefault();
        setDrag({ guestId, label, x: ev.clientX, y: ev.clientY });
      };
      const up = (ev: PointerEvent) => {
        done();
        if (!active) {
          onClick();
          return;
        }
        setDrag(null);
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const chair = el?.closest<SVGElement>("[data-seat]");
        if (chair?.dataset.pieceId && chair.dataset.seat) {
          onDropRef.current(guestId, {
            kind: "chair",
            pieceId: chair.dataset.pieceId,
            seat: chair.dataset.seat,
          });
        } else if (el?.closest("[data-plan-canvas]")) {
          onDropRef.current(guestId, { kind: "canvas" });
        } else {
          onDropRef.current(guestId, { kind: "outside" });
        }
      };
      const cancel = () => {
        done();
        setDrag(null);
      };
      const done = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        cleanup.current = null;
      };
      cleanup.current?.();
      cleanup.current = done;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    },
    [],
  );

  return { drag, start };
}
