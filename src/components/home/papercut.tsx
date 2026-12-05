import type { CSSProperties, ReactNode } from "react";

/**
 * Hand-built SVG "wycinanki" (Polish folk papercut) pieces for the landing hero.
 * Pure server-rendered SVG; all motion is CSS (papercut.css), so no client JS
 * and nothing for the CSP to block. Elements with an entrance animation are
 * always wrapped: the outer <g> carries the SVG position (transform attribute),
 * the inner <g> the CSS transform, because a CSS transform would override it.
 */

const C = {
  magenta: "#e23b7e",
  saffron: "#f5b530",
  poppy: "#e8442e",
  green: "#1f9d63",
  greenDeep: "#14724a",
  leaf: "#2fbf7a",
  kobalt: "#1a2466",
  paper: "#ffffff",
} as const;

type Palette = readonly [outer: string, inner: string, disk: string];

const PALETTES = {
  magenta: [C.magenta, C.saffron, C.poppy],
  saffron: [C.saffron, C.poppy, C.magenta],
  poppy: [C.poppy, C.saffron, C.magenta],
  paper: [C.paper, C.magenta, C.saffron],
} satisfies Record<string, Palette>;

/** Inline animation delay (seconds) consumed by the classes in papercut.css. */
export const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Teardrop petal pointing up from the origin. */
function petal(length: number, width: number) {
  const L = r1(length);
  const W = r1(width);
  return `M0 0C${W} ${r1(-L * 0.3)} ${r1(W * 0.6)} ${r1(-L * 0.85)} 0 ${-L}C${r1(-W * 0.6)} ${r1(-L * 0.85)} ${-W} ${r1(-L * 0.3)} 0 0Z`;
}

const LEAF = "M0 0C16 -11 34 -11 50 0C34 11 16 11 0 0Z";

export function Rosette({
  r,
  palette,
  petals = 12,
}: {
  r: number;
  palette: Palette;
  petals?: number;
}) {
  const [outer, inner, disk] = palette;
  const step = 360 / petals;
  const ring = Array.from({ length: petals }, (_, i) => i * step);
  return (
    <g>
      {ring.map((a) => (
        <path
          key={`o${a}`}
          d={petal(r, r * 0.3)}
          fill={outer}
          transform={`rotate(${a})`}
        />
      ))}
      {ring.map((a) => (
        <path
          key={`i${a}`}
          d={petal(r * 0.7, r * 0.26)}
          fill={inner}
          transform={`rotate(${a + step / 2})`}
        />
      ))}
      <circle r={r1(r * 0.4)} fill={disk} />
      {ring.map((a) => (
        <circle
          key={`d${a}`}
          r={r1(Math.max(r * 0.045, 1.2))}
          cx={0}
          cy={r1(-r * 0.29)}
          fill={C.paper}
          transform={`rotate(${a})`}
        />
      ))}
      <circle r={r1(r * 0.14)} fill={inner} />
    </g>
  );
}

function Tulip({ size, palette }: { size: number; palette: Palette }) {
  const [outer, inner] = palette;
  return (
    <g>
      <path d={petal(size, size * 0.38)} fill={outer} transform="rotate(-32)" />
      <path d={petal(size, size * 0.38)} fill={outer} transform="rotate(32)" />
      <path d={petal(size * 1.15, size * 0.42)} fill={inner} />
      <circle r={r1(size * 0.12)} cy={r1(-size * 0.45)} fill={C.paper} />
    </g>
  );
}

type StalkProps = {
  x: number;
  base: number;
  h: number;
  lean?: number;
  r: number;
  palette: Palette;
  head?: "rosette" | "tulip";
  d: number;
};

/** Stem with leaves and a flower head; grows up, then the head blooms. */
function Stalk({
  x,
  base,
  h,
  lean = 0,
  r,
  palette,
  head = "rosette",
  d,
}: StalkProps) {
  const leafAt = (t: number, side: 1 | -1) => {
    const y = -h * t;
    const lx = lean * t * t;
    return (
      <path
        d={LEAF}
        fill={C.leaf}
        transform={`translate(${r1(lx)} ${r1(y)}) rotate(${side === 1 ? -35 : 215}) scale(${r1(0.5 + r / 80)})`}
      />
    );
  };
  return (
    <g transform={`translate(${x} ${base})`}>
      <g className="pc-grow pc-paper" style={delay(d)}>
        <path
          d={`M0 0Q${r1(lean * 0.2)} ${r1(-h * 0.55)} ${lean} ${-h}`}
          stroke={C.green}
          strokeWidth={Math.max(4, r / 6)}
          strokeLinecap="round"
          fill="none"
        />
        {leafAt(0.38, 1)}
        {leafAt(0.6, -1)}
        <g transform={`translate(${lean} ${-h})`}>
          <g className="pc-bloom" style={delay(d + 0.45)}>
            {head === "rosette" ? (
              <Rosette r={r} palette={palette} />
            ) : (
              <Tulip size={r * 1.3} palette={palette} />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}

/** Folk bird facing right, feet at the origin. */
function Bird({ fill }: { fill: string }) {
  const detail = fill === C.paper ? C.magenta : C.paper;
  return (
    <g>
      {[-55, -80, -105].map((a) => (
        <path
          key={a}
          d={petal(30, 7)}
          fill={a === -80 ? C.saffron : C.poppy}
          transform={`translate(-16 -24) rotate(${a})`}
        />
      ))}
      <line
        x1={-4}
        y1={-11}
        x2={-4}
        y2={0}
        stroke={C.saffron}
        strokeWidth={2.5}
      />
      <line
        x1={4}
        y1={-11}
        x2={4}
        y2={0}
        stroke={C.saffron}
        strokeWidth={2.5}
      />
      <ellipse cx={0} cy={-24} rx={22} ry={14} fill={fill} />
      <path
        d={LEAF}
        fill={C.saffron}
        transform="translate(-12 -25) scale(0.48)"
      />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={-6 + i * 6} cy={-17} r={1.6} fill={detail} />
      ))}
      <circle cx={19} cy={-38} r={9} fill={fill} />
      <circle cx={21.5} cy={-39.5} r={2} fill={detail} />
      <path d="M27 -40L37 -37L27 -34Z" fill={C.saffron} />
      <path
        d={petal(12, 4)}
        fill={C.poppy}
        transform="translate(16 -46) rotate(-25)"
      />
    </g>
  );
}

function scallopedHill(
  base: number,
  amp: number,
  count: number,
  wave: number,
  phase: number,
) {
  const w = 1200 / count;
  const yAt = (i: number) =>
    base + Math.sin((i / count) * Math.PI * 3 + phase) * wave;
  let d = `M0 360L0 ${r1(yAt(0))}`;
  for (let i = 0; i < count; i++) {
    const y0 = yAt(i);
    const y1 = yAt(i + 1);
    d += `Q${r1(i * w + w / 2)} ${r1(Math.min(y0, y1) - amp)} ${r1((i + 1) * w)} ${r1(y1)}`;
  }
  return `${d}L1200 360Z`;
}

const BACK_STALKS: Omit<StalkProps, "d">[] = [
  { x: 70, base: 330, h: 235, lean: -12, r: 34, palette: PALETTES.magenta },
  { x: 180, base: 330, h: 165, lean: 10, r: 25, palette: PALETTES.saffron },
  { x: 295, base: 330, h: 215, lean: -6, r: 30, palette: PALETTES.poppy },
  { x: 405, base: 330, h: 150, lean: 8, r: 23, palette: PALETTES.paper },
  { x: 480, base: 330, h: 112, lean: -4, r: 17, palette: PALETTES.saffron },
  { x: 720, base: 330, h: 112, lean: 4, r: 17, palette: PALETTES.saffron },
  { x: 795, base: 330, h: 150, lean: -8, r: 23, palette: PALETTES.paper },
  { x: 905, base: 330, h: 215, lean: 6, r: 30, palette: PALETTES.poppy },
  { x: 1020, base: 330, h: 165, lean: -10, r: 25, palette: PALETTES.saffron },
  { x: 1130, base: 330, h: 235, lean: 12, r: 34, palette: PALETTES.magenta },
];

const FRONT_FLOWERS: Omit<StalkProps, "d" | "base">[] = [
  { x: 30, h: 70, lean: 6, r: 16, palette: PALETTES.saffron, head: "tulip" },
  { x: 130, h: 92, lean: -5, r: 15, palette: PALETTES.paper },
  { x: 240, h: 64, lean: 4, r: 15, palette: PALETTES.magenta, head: "tulip" },
  { x: 350, h: 84, lean: -6, r: 14, palette: PALETTES.poppy },
  { x: 455, h: 60, lean: 3, r: 13, palette: PALETTES.paper, head: "tulip" },
  { x: 745, h: 60, lean: -3, r: 13, palette: PALETTES.paper, head: "tulip" },
  { x: 850, h: 84, lean: 6, r: 14, palette: PALETTES.poppy },
  { x: 960, h: 64, lean: -4, r: 15, palette: PALETTES.magenta, head: "tulip" },
  { x: 1070, h: 92, lean: 5, r: 15, palette: PALETTES.paper },
  { x: 1170, h: 70, lean: -6, r: 16, palette: PALETTES.saffron, head: "tulip" },
];

/** Symmetric "drzewko życia", the classic centrepiece of a wycinanka. */
function TreeOfLife() {
  const head = (x: number, y: number, d: number, node: ReactNode) => (
    <g transform={`translate(${x} ${y})`}>
      <g className="pc-bloom" style={delay(d)}>
        {node}
      </g>
    </g>
  );
  return (
    <g transform="translate(600 300)">
      <g className="pc-grow pc-paper" style={delay(1.2)}>
        <g stroke={C.green} strokeLinecap="round" fill="none">
          <path d="M0 0V-178" strokeWidth={7} />
          <path
            d="M0 -62Q-26 -70 -46 -100M0 -62Q26 -70 46 -100"
            strokeWidth={4.5}
          />
          <path
            d="M0 -118Q-20 -126 -34 -150M0 -118Q20 -126 34 -150"
            strokeWidth={4}
          />
        </g>
        <path
          d={LEAF}
          fill={C.leaf}
          transform="translate(0 -28) rotate(-28) scale(0.62)"
        />
        <path
          d={LEAF}
          fill={C.leaf}
          transform="translate(0 -28) rotate(208) scale(0.62)"
        />
        {head(
          -46,
          -100,
          1.65,
          <g transform="rotate(-28)">
            <Tulip size={19} palette={PALETTES.saffron} />
          </g>,
        )}
        {head(
          46,
          -100,
          1.7,
          <g transform="rotate(28)">
            <Tulip size={19} palette={PALETTES.saffron} />
          </g>,
        )}
        {head(
          -34,
          -150,
          1.8,
          <Rosette r={12} palette={PALETTES.paper} petals={8} />,
        )}
        {head(
          34,
          -150,
          1.85,
          <Rosette r={12} palette={PALETTES.paper} petals={8} />,
        )}
        {head(
          0,
          -190,
          1.95,
          <Rosette r={27} palette={PALETTES.magenta} petals={14} />,
        )}
      </g>
    </g>
  );
}

/** Distance from the centre line, used to stagger growth outward-in. */
const fromEdge = (x: number) => 1 - Math.abs(x - 600) / 600;

/**
 * Bottom meadow: layered scalloped hills, flowers and a pair of birds. The
 * front layer is white so the hero ends in a cut-paper edge over the page.
 */
export function Meadow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 360"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g className="pc-rise" style={delay(0.15)}>
        <path d={scallopedHill(215, 16, 12, 26, 0.4)} fill={C.greenDeep} />
      </g>

      {BACK_STALKS.map((s) => (
        <Stalk key={s.x} {...s} d={0.55 + fromEdge(s.x) * 0.6} />
      ))}

      <g className="pc-rise" style={delay(0.3)}>
        <path d={scallopedHill(268, 12, 16, 14, 2.1)} fill={C.green} />
      </g>

      {FRONT_FLOWERS.map((s) => (
        <Stalk key={s.x} {...s} base={350} d={0.9 + fromEdge(s.x) * 0.5} />
      ))}

      <TreeOfLife />

      {/* The couple: two birds facing each other under the tree. */}
      <g transform="translate(556 300)">
        <g className="pc-hop pc-paper" style={delay(1.7)}>
          <Bird fill={C.magenta} />
        </g>
      </g>
      <g transform="translate(644 300) scale(-1 1)">
        <g className="pc-hop pc-paper" style={delay(1.85)}>
          <Bird fill={C.paper} />
        </g>
      </g>

      <g className="pc-rise" style={delay(0.45)}>
        <path d={scallopedHill(334, 7, 40, 4, 0)} fill={C.paper} />
      </g>
    </svg>
  );
}

/** Large rosette peeking in from a top corner. */
export function CornerRosette({
  className,
  palette,
  d,
}: {
  className?: string;
  palette: keyof typeof PALETTES;
  d: number;
}) {
  return (
    <svg
      viewBox="-100 -100 200 200"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g className="pc-spin-in" style={delay(d)}>
        <g className="pc-turn">
          {Array.from({ length: 24 }, (_, i) => (
            <circle
              key={i}
              r={2.6}
              cy={-97}
              fill={C.saffron}
              transform={`rotate(${i * 15})`}
            />
          ))}
          <Rosette r={90} palette={PALETTES[palette]} petals={16} />
          <g transform="rotate(11.25)">
            <Rosette r={34} palette={PALETTES.paper} petals={8} />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Rosette medallion standing in for the "i" between the names. */
export function NamesMedallion() {
  return (
    <svg viewBox="-50 -50 100 100" className="size-full" aria-hidden="true">
      <Rosette r={48} palette={PALETTES.paper} petals={10} />
      <circle r={25} fill={C.kobalt} />
    </svg>
  );
}

const CONFETTI = [
  { x: 6, c: C.magenta, d: 0.6, t: 4.2, s: 1 },
  { x: 14, c: C.saffron, d: 1.1, t: 5.0, s: 0.8 },
  { x: 22, c: C.paper, d: 0.3, t: 4.6, s: 0.7 },
  { x: 29, c: C.leaf, d: 1.5, t: 4.4, s: 1.1 },
  { x: 36, c: C.poppy, d: 0.8, t: 5.4, s: 0.9 },
  { x: 43, c: C.saffron, d: 1.9, t: 4.1, s: 0.7 },
  { x: 50, c: C.magenta, d: 0.5, t: 4.8, s: 1.2 },
  { x: 57, c: C.paper, d: 1.3, t: 5.2, s: 0.8 },
  { x: 64, c: C.leaf, d: 0.9, t: 4.3, s: 1 },
  { x: 71, c: C.poppy, d: 1.7, t: 5.0, s: 0.75 },
  { x: 78, c: C.saffron, d: 0.4, t: 4.7, s: 1.1 },
  { x: 85, c: C.magenta, d: 1.2, t: 4.5, s: 0.85 },
  { x: 92, c: C.paper, d: 2.0, t: 5.3, s: 0.9 },
  { x: 97, c: C.leaf, d: 0.7, t: 4.9, s: 0.7 },
];

/** Paper petals drifting down once during the entrance. */
export function PetalShower() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-hidden="true"
    >
      {CONFETTI.map((p, i) => (
        <span
          key={i}
          className="pc-petal"
          style={
            {
              left: `${p.x}%`,
              "--c": p.c,
              "--d": `${p.d}s`,
              "--t": `${p.t}s`,
              "--s": p.s,
              "--drift": `${i % 2 ? -1 : 1}`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
