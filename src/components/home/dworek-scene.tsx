import type { CSSProperties } from "react";

/**
 * Papercut-style night scene of the manor house (dworek) for the landing hero:
 * hip roof with "eyebrow" dormers, a sunburst wooden gable over the porch,
 * shuttered windows that light up, framing park trees and a garden in front.
 *
 * Pure server-rendered SVG; all motion is CSS (dworek.css), so no client JS.
 * Shapes come from a seeded PRNG, so the markup is deterministic.
 * Elements with an entrance animation keep their SVG position on an outer <g>
 * (transform attribute) and the CSS animation on an inner <g>, because a CSS
 * transform would override the attribute.
 *
 * viewBox 1600×900, rendered with `slice`: the manor (x 530–1070) stays in
 * view on a narrow phone, the outer trees only show on wider screens.
 */

const C = {
  farRidge: "#143630",
  nearRidge: "#1a4239",
  treeFar: "#173b33",
  treeDark: "#1c4237",
  treeMid: "#255444",
  treeLight: "#346b56",
  treeLit: "#4a8569",
  trunk: "#33271e",
  wall: "#eadfc6",
  wallShade: "#cdbd99",
  trim: "#f3ead6",
  plinth: "#b4a684",
  roofDeep: "#39414a",
  shingle: "#66717c",
  fascia: "#2f353b",
  wood: "#8b5a33",
  woodLight: "#b98552",
  woodDark: "#6b4326",
  shutter: "#94633a",
  glassOff: "#25332f",
  mullion: "#5b4430",
  silhouette: "#3d2513",
  stone: "#8f8772",
  ground: "#22362f",
  gold: "#d8b462",
  goldSoft: "#e9cf8a",
  glow: "#ffe3a1",
  rose: "#d98a9c",
  roseDeep: "#b85f74",
  roseLight: "#f0b8c4",
  daisy: "#f4ecd8",
  geranium: "#cf4f5f",
  night: "#0d2420",
} as const;

/** Inline animation delay (seconds) consumed by dworek.css. */
export const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

const f = (n: number) => Math.round(n * 10) / 10;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Scalloped blob, like a treetop or a bush cut from paper. */
function blob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n: number,
  seed: number,
  jitter = 0.12,
) {
  const r = rng(seed);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + r() * 0.25;
    const k = 1 - jitter + r() * jitter * 2;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as const;
  });
  // Each point arcs to the next one; the last arcs back to the start.
  const [start] = pts;
  if (!start) return "";
  let d = `M${f(start[0])} ${f(start[1])}`;
  let [x1, y1] = start;
  for (const [x2, y2] of [...pts.slice(1), start]) {
    const rad = f(Math.hypot(x2 - x1, y2 - y1) * (0.56 + r() * 0.16));
    d += `A${rad} ${rad} 0 0 1 ${f(x2)} ${f(y2)}`;
    [x1, y1] = [x2, y2];
  }
  return `${d}Z`;
}

/** A tree line across the whole width, made of rounded crowns. */
function ridge(y: number, amp: number, step: number, seed: number) {
  const r = rng(seed);
  let x = -40;
  let d = `M-40 900L-40 ${f(y)}`;
  while (x < 1640) {
    const nx = x + step * (0.7 + r() * 0.6);
    const ny = y - r() * amp;
    const rad = f((nx - x) * (0.56 + r() * 0.2));
    d += `A${rad} ${rad} 0 0 1 ${f(nx)} ${f(ny)}`;
    x = nx;
  }
  return `${d}L1640 900Z`;
}

/** Teardrop leaf pointing up from the origin. */
function leaf(length: number, width: number) {
  const L = f(length);
  const W = f(width);
  return `M0 0C${W} ${f(-L * 0.3)} ${f(W * 0.75)} ${f(-L * 0.8)} 0 ${-L}C${f(-W * 0.75)} ${f(-L * 0.8)} ${-W} ${f(-L * 0.3)} 0 0Z`;
}

function Defs() {
  return (
    <defs>
      <filter id="dw-paper" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow
          dx="0"
          dy="4"
          stdDeviation="4"
          floodColor="#03100d"
          floodOpacity="0.5"
        />
      </filter>
      <filter id="dw-blur" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <radialGradient id="dw-halo">
        <stop offset="0" stopColor={C.glow} stopOpacity="0.75" />
        <stop offset="0.45" stopColor={C.gold} stopOpacity="0.28" />
        <stop offset="1" stopColor={C.gold} stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dw-horizon" cx="0.5" cy="0.62" r="0.5">
        <stop offset="0" stopColor={C.gold} stopOpacity="0.22" />
        <stop offset="1" stopColor={C.gold} stopOpacity="0" />
      </radialGradient>
      <linearGradient id="dw-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1c4" />
        <stop offset="1" stopColor="#f2b552" />
      </linearGradient>
      <linearGradient id="dw-door" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff4d0" />
        <stop offset="0.6" stopColor="#ffd27a" />
        <stop offset="1" stopColor="#e9a443" />
      </linearGradient>
      <linearGradient id="dw-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.wall} />
        <stop offset="1" stopColor="#d6c7a5" />
      </linearGradient>
      <linearGradient id="dw-roof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a646e" />
        <stop offset="1" stopColor={C.roofDeep} />
      </linearGradient>
      <linearGradient id="dw-lawn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a7259" />
        <stop offset="1" stopColor="#1f4639" />
      </linearGradient>
      <linearGradient id="dw-fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.night} stopOpacity="0" />
        <stop offset="1" stopColor={C.night} />
      </linearGradient>
      <clipPath id="dw-roof-clip">
        <path d="M530 505L720 335H880L1070 505Z" />
      </clipPath>
    </defs>
  );
}

function Sky() {
  const r = rng(7);
  const stars = Array.from({ length: 34 }, () => ({
    x: f(r() * 1600),
    y: f(20 + r() * 300),
    s: f(0.8 + r() * 1.2),
    o: f(0.35 + r() * 0.55),
  }));
  return (
    <g className="dw-fade" style={delay(0)}>
      <rect width="1600" height="900" fill="url(#dw-horizon)" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={C.trim} opacity={s.o} />
      ))}
      {/* Crescent moon */}
      <circle cx="1030" cy="205" r="70" fill="url(#dw-halo)" opacity="0.5" />
      <path
        d="M1030 179A26 26 0 1 1 1030 231A21 26 0 1 0 1030 179Z"
        fill={C.goldSoft}
      />
    </g>
  );
}

type Crown = [cx: number, cy: number, rx: number, ry: number, tone: string];

function Tree({
  trunk,
  crowns,
  seed,
}: {
  trunk: [x: number, base: number, top: number, width: number];
  crowns: Crown[];
  seed: number;
}) {
  const [x, base, top, w] = trunk;
  const mid = f((base + top) / 2);
  const d = `M${x - w} ${base}C${f(x - w * 0.6)} ${mid} ${f(x - w * 0.35)} ${top + 30} ${f(x - w * 0.2)} ${top}L${f(x + w * 0.2)} ${top}C${f(x + w * 0.35)} ${top + 30} ${f(x + w * 0.6)} ${mid} ${x + w} ${base}Z`;
  return (
    <g filter="url(#dw-paper)">
      <path d={d} fill={C.trunk} />
      {crowns.map(([cx, cy, rx, ry, tone], i) => (
        <path
          key={i}
          d={blob(
            cx,
            cy,
            rx,
            ry,
            Math.max(7, Math.round((rx + ry) / 28)),
            seed + i * 13,
          )}
          fill={tone}
        />
      ))}
    </g>
  );
}

function Window({ cx, d }: { cx: number; d: number }) {
  return (
    <g>
      <circle
        cx={cx}
        cy="572"
        r="58"
        fill="url(#dw-halo)"
        className="dw-light"
        style={delay(d)}
      />
      <rect x={cx - 31} y="544" width="14" height="56" fill={C.shutter} />
      <rect x={cx + 17} y="544" width="14" height="56" fill={C.shutter} />
      <path
        d={`M${cx - 29} 558H${cx - 19}M${cx - 29} 572H${cx - 19}M${cx - 29} 586H${cx - 19}M${cx + 19} 558H${cx + 29}M${cx + 19} 572H${cx + 29}M${cx + 19} 586H${cx + 29}`}
        stroke={C.woodDark}
        strokeWidth="1.5"
        opacity="0.6"
      />
      <rect x={cx - 21} y="537" width="42" height="7" fill={C.trim} />
      <rect x={cx - 17} y="544" width="34" height="56" fill={C.trim} />
      <rect x={cx - 13} y="548" width="26" height="48" fill={C.glassOff} />
      <rect
        x={cx - 13}
        y="548"
        width="26"
        height="48"
        fill="url(#dw-glass)"
        className="dw-light"
        style={delay(d)}
      />
      <path
        d={`M${cx} 548V596M${cx - 13} 566H${cx + 13}`}
        stroke={C.mullion}
        strokeWidth="2"
      />
      {/* Window box with geraniums */}
      <rect
        x={cx - 20}
        y="600"
        width="40"
        height="7"
        rx="1"
        fill={C.woodDark}
      />
      {[-14, -7, 0, 7, 14].map((dx, i) => (
        <circle
          key={dx}
          cx={cx + dx}
          cy={i % 2 ? 597 : 599}
          r="4.2"
          fill={i % 2 ? C.geranium : "#e0707f"}
        />
      ))}
    </g>
  );
}

function Ivy({
  path,
  count,
  seed,
}: {
  path: [x1: number, y1: number, x2: number, y2: number];
  count: number;
  seed: number;
}) {
  const r = rng(seed);
  const [x1, y1, x2, y2] = path;
  const leaves = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return {
      x: f(x1 + (x2 - x1) * t + (r() - 0.5) * 12),
      y: f(y1 + (y2 - y1) * t + (r() - 0.5) * 8),
      rot: f(r() * 360),
      s: f(0.7 + r() * 0.6),
      tone: r() > 0.5 ? "#4f8a5a" : "#3a6e48",
    };
  });
  return (
    <g>
      {leaves.map((l, i) => (
        <path
          key={i}
          d={leaf(9 * l.s, 4.5 * l.s)}
          fill={l.tone}
          transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}
        />
      ))}
    </g>
  );
}

function Manor() {
  // Shingle rows: fish-scale strokes clipped to the roof.
  const shingles = Array.from({ length: 12 }, (_, row) => {
    const y = 347 + row * 13;
    const off = row % 2 ? 8 : 0;
    let d = `M${520 + off} ${y}`;
    for (let x = 520 + off; x < 1080; x += 16) d += "a8 6 0 0 0 16 0";
    return d;
  }).join("");

  // Sunburst rays of the wooden gable, from the bottom centre to its edges.
  const rays = Array.from({ length: 11 }, (_, i) => {
    const t = (i + 1) / 12;
    const [x, y] =
      t <= 0.5
        ? [722 + 78 * (t * 2), 494 - 72 * (t * 2)]
        : [800 + 78 * ((t - 0.5) * 2), 422 + 72 * ((t - 0.5) * 2)];
    return `M800 494L${f(x)} ${f(y)}`;
  }).join("");

  return (
    <g filter="url(#dw-paper)">
      {/* Chimneys (bottoms hidden behind the roof) */}
      {[735, 835].map((x) => (
        <g key={x}>
          <rect x={x} y="300" width="30" height="50" fill={C.trim} />
          <rect x={x - 4} y="294" width="38" height="9" fill="#ddd2b8" />
        </g>
      ))}

      {/* Hip roof */}
      <path d="M530 505L720 335H880L1070 505Z" fill="url(#dw-roof)" />
      <path
        d={shingles}
        clipPath="url(#dw-roof-clip)"
        fill="none"
        stroke={C.shingle}
        strokeWidth="1.4"
        opacity="0.55"
      />
      <path
        d="M530 505L720 335M1070 505L880 335"
        stroke={C.roofDeep}
        strokeWidth="3"
      />

      {/* Eyebrow dormers ("wole oczka") */}
      {[655, 945].map((cx, i) => (
        <g key={cx}>
          <path
            d={`M${cx - 34} 458C${cx - 16} 458 ${cx - 16} 420 ${cx} 420C${cx + 16} 420 ${cx + 16} 458 ${cx + 34} 458Z`}
            fill="#56606a"
          />
          <path
            d={`M${cx - 13} 456A13 12 0 0 1 ${cx + 13} 456Z`}
            fill={C.glassOff}
          />
          <path
            d={`M${cx - 13} 456A13 12 0 0 1 ${cx + 13} 456Z`}
            fill="url(#dw-glass)"
            className="dw-light"
            style={delay(2.15 + i * 0.12)}
          />
          <path d={`M${cx} 444V456`} stroke={C.mullion} strokeWidth="1.5" />
        </g>
      ))}

      {/* Walls and plinth */}
      <rect x="560" y="505" width="480" height="125" fill="url(#dw-wall)" />
      <rect x="556" y="628" width="488" height="14" fill={C.plinth} />

      {/* Porch recess, the arched door and the couple in the doorway */}
      <rect x="712" y="505" width="176" height="123" fill={C.wallShade} />
      <circle
        cx="800"
        cy="600"
        r="90"
        fill="url(#dw-halo)"
        className="dw-light"
        style={delay(1.9)}
      />
      <path d="M769 628V566A31 31 0 0 1 831 566V628Z" fill={C.woodDark} />
      <path d="M775 628V568A25 25 0 0 1 825 568V628Z" fill={C.glassOff} />
      <path
        d="M775 628V568A25 25 0 0 1 825 568V628Z"
        fill="url(#dw-door)"
        className="dw-light"
        style={delay(1.9)}
      />
      <g className="dw-light" fill={C.silhouette} style={delay(2.5)}>
        <circle cx="791.5" cy="580" r="5" />
        <path d="M785 628L785.5 600Q785 588 791.5 587Q798 588 798 600L797.5 628Z" />
        <circle cx="808.5" cy="582.5" r="4.5" />
        <path d="M803 628Q805 612 804 598Q808.5 590 813 598Q812 612 817 628Z" />
        <path
          d="M797 597Q801 601 805 599"
          stroke={C.silhouette}
          strokeWidth="2.4"
          fill="none"
        />
      </g>
      {[722, 866].map((x) => (
        <g key={x}>
          <rect x={x} y="512" width="12" height="116" fill={C.trim} />
          <rect x={x - 3} y="508" width="18" height="7" fill={C.trim} />
          <rect x={x - 3} y="622" width="18" height="6" fill="#e2d7bd" />
        </g>
      ))}

      {/* Shuttered windows light up one after another */}
      <Window cx={600} d={1.3} />
      <Window cx={666} d={1.45} />
      <Window cx={934} d={1.6} />
      <Window cx={1000} d={1.75} />

      {/* Fascia along the eaves */}
      <rect x="526" y="500" width="548" height="9" fill={C.fascia} />

      {/* Sunburst wooden gable over the porch */}
      <path d="M708 500L800 410L892 500Z" fill={C.trim} />
      <path d="M722 494L800 422L878 494Z" fill={C.wood} />
      <path d={rays} stroke={C.woodLight} strokeWidth="2.6" />
      <path d="M786 494A14 14 0 0 1 814 494Z" fill={C.woodLight} />
      <path
        d="M698 508L800 404L902 508"
        fill="none"
        stroke={C.roofDeep}
        strokeWidth="10"
      />

      {/* Ivy climbing the porch, as on the real house */}
      <Ivy path={[728, 628, 716, 505]} count={22} seed={11} />
      <Ivy path={[716, 505, 790, 430]} count={14} seed={12} />
      <Ivy path={[872, 628, 884, 520]} count={18} seed={13} />
      <Ivy path={[740, 508, 860, 508]} count={16} seed={14} />

      {/* Front steps */}
      <rect x="763" y="640" width="74" height="8" fill={C.stone} />
      <rect x="753" y="647" width="94" height="8" fill="#7d7663" />
    </g>
  );
}

function Hedges() {
  const xs = [572, 602, 632, 662, 692, 726, 874, 908, 938, 968, 998, 1028];
  const r = rng(31);
  const flowers = ["#e08a9a", C.daisy, "#e8c45c"];
  return (
    <g filter="url(#dw-paper)">
      {xs.map((x, i) => (
        <path
          key={x}
          d={blob(x, 636, 21, 15, 7, 40 + i)}
          fill={i % 2 ? C.treeMid : C.treeDark}
        />
      ))}
      {xs.flatMap((x, i) =>
        [0, 1, 2].map((k) => (
          <circle
            key={`${i}-${k}`}
            cx={f(x - 12 + r() * 24)}
            cy={f(626 + r() * 14)}
            r="2.6"
            fill={flowers[(i + k) % 3]}
          />
        )),
      )}
    </g>
  );
}

function Garden() {
  // Low box hedge along the far rim of the oval lawn.
  const rim = Array.from({ length: 26 }, (_, i) => {
    const a = Math.PI * (1.04 + (i / 25) * 0.92);
    return [f(800 + Math.cos(a) * 470), f(800 + Math.sin(a) * 110)] as const;
  });
  return (
    <g>
      <path d="M-40 900L-40 652Q800 618 1640 652L1640 900Z" fill={C.ground} />
      <ellipse
        cx="800"
        cy="666"
        rx="160"
        ry="26"
        fill="url(#dw-halo)"
        className="dw-light"
        style={delay(2)}
      />
      <g filter="url(#dw-paper)">
        <ellipse cx="800" cy="800" rx="470" ry="110" fill="url(#dw-lawn)" />
        <ellipse
          cx="800"
          cy="806"
          rx="400"
          ry="84"
          fill="none"
          stroke={C.treeLit}
          strokeWidth="2"
          opacity="0.35"
        />
        {rim.map(([x, y], i) => (
          <path
            key={i}
            d={blob(x, y, 20, 11, 6, 70 + i)}
            fill={i % 2 ? C.treeDark : C.treeMid}
          />
        ))}
      </g>
    </g>
  );
}

const ROSES: [dx: number, dy: number, scale: number][] = [
  [40, -78, 1],
  [-30, -50, 0.85],
  [95, -40, 0.75],
];
const DAISIES: [dx: number, dy: number][] = [
  [-70, -96],
  [10, -130],
  [130, -92],
];

function Plant({
  x,
  y,
  seed,
  flip = false,
  scale = 1,
}: {
  x: number;
  y: number;
  seed: number;
  flip?: boolean;
  scale?: number;
}) {
  const r = rng(seed);
  const leaves = Array.from({ length: 9 }, (_, i) => ({
    rot: f(-78 + i * 18 + (r() - 0.5) * 10),
    len: f(110 + r() * 90),
    w: f(22 + r() * 12),
    tone: [C.treeDark, C.treeMid, C.treeLight][i % 3],
  }));
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
    >
      <g filter="url(#dw-paper)">
        {leaves.map((l, i) => (
          <g key={i} transform={`rotate(${l.rot})`}>
            <path d={leaf(l.len, l.w)} fill={l.tone} />
            <path
              d={`M0 -6V${f(-l.len * 0.85)}`}
              stroke={C.treeLit}
              strokeWidth="1.6"
              opacity="0.6"
            />
          </g>
        ))}
        {DAISIES.map(([dx, dy], i) => (
          <g key={`d${i}`} transform={`translate(${dx} ${dy})`}>
            {Array.from({ length: 10 }, (_, k) => (
              <ellipse
                key={k}
                cx="0"
                cy="-9"
                rx="3.4"
                ry="9"
                fill={C.daisy}
                transform={`rotate(${k * 36})`}
              />
            ))}
            <circle r="5" fill="#e2b94e" />
          </g>
        ))}
        {ROSES.map(([dx, dy, s], i) => (
          <g key={`r${i}`} transform={`translate(${dx} ${dy}) scale(${s})`}>
            <circle r="17" fill={C.roseDeep} />
            <circle r="13" cx="-1" cy="-1" fill={C.rose} />
            <circle r="8.5" cx="-1.5" cy="-1.5" fill={C.roseLight} />
            <path
              d="M-6 -2A6 6 0 0 1 4 -4A4 4 0 0 1 -1 3"
              stroke={C.roseDeep}
              strokeWidth="1.6"
              fill="none"
            />
          </g>
        ))}
      </g>
    </g>
  );
}

function Fireflies() {
  const r = rng(99);
  const flies = Array.from({ length: 18 }, (_, i) => ({
    x: f(
      i < 14 ? 440 + r() * 720 : r() > 0.5 ? 120 + r() * 260 : 1220 + r() * 260,
    ),
    y: f(470 + r() * 330),
    style: {
      "--d": `${f(2.4 + r() * 4)}s`,
      "--t": `${f(4 + r() * 4)}s`,
      "--dx": `${f((r() - 0.5) * 40)}px`,
      "--dy": `${f(-10 - r() * 30)}px`,
    } as CSSProperties,
  }));
  return (
    <g>
      {flies.map((fl, i) => (
        <g key={i} transform={`translate(${fl.x} ${fl.y})`}>
          <g className="dw-firefly" style={fl.style}>
            <circle r="9" fill={C.gold} opacity="0.25" filter="url(#dw-blur)" />
            <circle r="2.4" fill={C.glow} />
          </g>
        </g>
      ))}
    </g>
  );
}

export function DworekScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <Defs />
      <Sky />

      <g className="dw-rise" style={delay(0.1)}>
        <path d={ridge(400, 70, 120, 3)} fill={C.farRidge} />
      </g>
      <g className="dw-rise" style={delay(0.2)}>
        <path
          d={ridge(470, 50, 90, 5)}
          fill={C.nearRidge}
          filter="url(#dw-paper)"
        />
      </g>

      {/* Outer park trees, only visible on wide screens */}
      <g className="dw-left" style={delay(0.35)}>
        <Tree
          seed={201}
          trunk={[160, 700, 420, 18]}
          crowns={[
            [150, 360, 190, 250, C.treeFar],
            [120, 330, 140, 170, C.treeDark],
            [60, 520, 120, 110, C.treeDark],
          ]}
        />
      </g>
      <g className="dw-right" style={delay(0.35)}>
        <Tree
          seed={301}
          trunk={[1460, 700, 420, 18]}
          crowns={[
            [1470, 350, 200, 260, C.treeFar],
            [1500, 320, 150, 180, C.treeDark],
            [1570, 520, 120, 110, C.treeDark],
          ]}
        />
      </g>

      <Garden />

      <g className="dw-rise" style={delay(0.3)}>
        <Manor />
      </g>
      <g className="dw-rise" style={delay(0.55)}>
        <Hedges />
      </g>

      {/* Framing trees in front of the manor's corners */}
      <g className="dw-left" style={delay(0.6)}>
        <Tree
          seed={401}
          trunk={[400, 720, 470, 16]}
          crowns={[
            [380, 410, 190, 210, C.treeDark],
            [350, 375, 150, 160, C.treeMid],
            [315, 325, 95, 95, C.treeLight],
            [505, 525, 72, 62, C.treeMid],
            [290, 570, 110, 90, C.treeDark],
            [268, 298, 48, 42, C.treeLit],
          ]}
        />
      </g>
      <g className="dw-right" style={delay(0.6)}>
        <Tree
          seed={501}
          trunk={[1230, 730, 460, 18]}
          crowns={[
            [1250, 400, 230, 245, C.treeDark],
            [1215, 380, 180, 190, C.treeMid],
            [1175, 320, 105, 105, C.treeLight],
            [1100, 565, 72, 62, C.treeMid],
            [1300, 560, 115, 90, C.treeDark],
            [1140, 290, 46, 42, C.treeLit],
          ]}
        />
      </g>

      {/* Foreground garden */}
      <g className="dw-rise" style={delay(0.9)}>
        <Plant x={120} y={910} seed={601} scale={1.15} />
        <Plant x={1480} y={910} seed={602} flip scale={1.15} />
        <Plant x={525} y={915} seed={603} />
        <Plant x={1075} y={915} seed={604} flip />
      </g>

      <rect y="760" width="1600" height="140" fill="url(#dw-fade)" />
      <Fireflies />
    </svg>
  );
}
