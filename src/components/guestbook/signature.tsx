"use client";

import { Eraser } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { cn } from "cn";
import { pl } from "@/content/pl";
import { SIGNATURE_H, SIGNATURE_W } from "@/lib/validation/guestbook";

const t = pl.guestbook;
/** Stay under the server limit (20 kB) with room to spare. */
const MAX_PATH = 18_000;
/** Skip points closer than this (viewBox units) to keep the path small. */
const MIN_STEP = 3;

/**
 * Hand-drawn signature on an SVG pad (600×200 viewBox). Produces compact path
 * data "M x y L x y …" with integer coordinates, which the server re-validates.
 */
export function SignaturePad({
  value,
  onChange,
  className,
}: {
  value: string | null;
  onChange: (path: string | null) => void;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const [path, setPath] = useState(value ?? "");
  const pathRef = useRef(path);

  const point = (e: PointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * SIGNATURE_W);
    const y = Math.round(((e.clientY - r.top) / r.height) * SIGNATURE_H);
    return [
      Math.min(SIGNATURE_W - 1, Math.max(0, x)),
      Math.min(SIGNATURE_H - 1, Math.max(0, y)),
    ];
  };

  const append = (segment: string) => {
    if (pathRef.current.length + segment.length > MAX_PATH) return;
    pathRef.current += segment;
    setPath(pathRef.current);
  };

  const down = (e: PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const [x, y] = point(e);
    last.current = [x, y];
    // A dot: move plus a 1-unit line so a tap still shows.
    append(`M${x} ${y}L${x + 1} ${y}`);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current || !last.current) return;
    const [x, y] = point(e);
    const [lx, ly] = last.current;
    if (Math.hypot(x - lx, y - ly) < MIN_STEP) return;
    last.current = [x, y];
    append(`L${x} ${y}`);
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    onChange(pathRef.current || null);
  };
  const clear = () => {
    pathRef.current = "";
    setPath("");
    onChange(null);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <svg
        ref={svg}
        viewBox={`0 0 ${SIGNATURE_W} ${SIGNATURE_H}`}
        role="img"
        aria-label={t.signatureAria}
        className="block aspect-3/1 w-full cursor-crosshair touch-none rounded-xl border border-dashed border-dwor-ink/35 bg-dwor-cream/40 text-dwor-night"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        <line
          x1={40}
          x2={SIGNATURE_W - 40}
          y1={SIGNATURE_H - 40}
          y2={SIGNATURE_H - 40}
          className="stroke-dwor-ink/20"
          strokeWidth={2}
        />
        {path && <SignaturePath d={path} />}
      </svg>
      <div className="flex items-center justify-between gap-3">
        <p className="text-base text-dwor-ink/70">{t.signatureHint}</p>
        <button
          type="button"
          onClick={clear}
          disabled={!path}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none disabled:no-underline disabled:opacity-50"
        >
          <Eraser aria-hidden className="size-5" />
          {t.signatureClear}
        </button>
      </div>
    </div>
  );
}

function SignaturePath({ d }: { d: string }) {
  return (
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Read-only signature (path data validated on the server before storing). */
export function SignatureView({
  d,
  name,
  className,
  ink = "text-dwor-night",
}: {
  d: string;
  name: string;
  className?: string;
  /** Text colour class for the stroke. */
  ink?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${SIGNATURE_W} ${SIGNATURE_H}`}
      role="img"
      aria-label={t.signatureAlt(name)}
      className={cn("block aspect-3/1 w-full max-w-60", ink, className)}
    >
      <SignaturePath d={d} />
    </svg>
  );
}
