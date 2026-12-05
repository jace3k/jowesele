import type { CSSProperties } from "react";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime, formatWeekday } from "@/lib/dates";
import { InView } from "./in-view";
import "./wedding-place.css";

/**
 * "Where" section: a flat, soft map (patchwork fields, forests, a river and a
 * lake) with a red route and a little bus heading to the green Wejherowo road
 * sign. Server-rendered SVG with seeded shapes; motion in wedding-place.css.
 *
 * viewBox 1600×900 with `slice`: the sign (x 600–1000) and the end of the route
 * stay in view on a narrow phone.
 */

/** Base colour of the map; the hero's bottom fades into it (hero.css). */
export const MAP_BASE = "#e3ecd0";

const C = {
  fields: ["#d6e5b6", "#cadfa5", "#e6e6c0", "#bdd69c", "#dbe9c4", "#efe8c6"],
  forest: "#a3c98d",
  forestDark: "#8dbb7a",
  water: "#9fd0e8",
  waterLight: "#c4e3f2",
  lane: "#f7f3e3",
  route: "#d24f45",
  sign: "#2f7a4c",
  bus: "#ffffff",
  busLine: "#c7ccd4",
  glass: "#8fb3c9",
  wheel: "#3b4048",
} as const;

/** Route from off the right edge, dipping south, then up under the sign. */
const ROUTE = "M1720 250C1460 320 1300 660 1040 660C900 660 800 600 800 412";

const f = (n: number) => Math.round(n * 10) / 10;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Patchwork of fields: a jittered grid of quads in a few soft tints. */
function Fields() {
  const r = rng(11);
  const cols = 17;
  const rows = 10;
  const pts = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: cols + 1 }, (_, x) => [
      f(x * 100 - 20 + (x > 0 && x < cols ? (r() - 0.5) * 60 : 0)),
      f(y * 95 - 20 + (y > 0 && y < rows ? (r() - 0.5) * 50 : 0)),
    ]),
  );
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const [a, b, c, d] = [
        pts[y]![x]!,
        pts[y]![x + 1]!,
        pts[y + 1]![x + 1]!,
        pts[y + 1]![x]!,
      ];
      cells.push(
        <path
          key={`${x}-${y}`}
          d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${c[0]} ${c[1]}L${d[0]} ${d[1]}Z`}
          fill={C.fields[Math.floor(r() * C.fields.length)]}
          stroke={C.lane}
          strokeWidth="3"
          strokeLinejoin="round"
        />,
      );
    }
  }
  return <g>{cells}</g>;
}

/** Forest patches as clusters of soft circles. */
function Forests() {
  const r = rng(23);
  const spots: [number, number][] = [
    [180, 260],
    [420, 140],
    [560, 760],
    [1200, 180],
    [1420, 560],
    [1180, 820],
    [300, 520],
  ];
  return (
    <g>
      {spots.map(([cx, cy], i) => (
        <g key={i}>
          {Array.from({ length: 7 }, (_, j) => (
            <circle
              key={j}
              cx={f(cx + (r() - 0.5) * 140)}
              cy={f(cy + (r() - 0.5) * 80)}
              r={f(26 + r() * 22)}
              fill={j % 3 === 0 ? C.forestDark : C.forest}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

function Water() {
  const river =
    "M930 -40C960 120 1080 200 1100 330C1120 460 1010 520 1080 640C1150 760 1300 800 1330 940";
  return (
    <g fill="none" strokeLinecap="round">
      <path d={river} stroke={C.water} strokeWidth="22" />
      <path d={river} stroke={C.waterLight} strokeWidth="6" opacity="0.8" />
      <path
        d="M170 690C210 640 320 650 340 700C360 750 300 800 230 790C160 780 140 730 170 690Z"
        fill={C.water}
      />
    </g>
  );
}

/** Small white coach, front to the left, centred on (0, 0). */
function Bus() {
  return (
    <g
      className="wm-bus"
      style={{ "--wm-path": `path("${ROUTE}")` } as CSSProperties}
    >
      <ellipse cx="0" cy="20" rx="64" ry="8" fill="#000" opacity="0.12" />
      <g transform="scale(1.3) translate(-48 -24)">
        <rect
          x="0"
          y="0"
          width="96"
          height="36"
          rx="9"
          fill={C.bus}
          stroke={C.busLine}
          strokeWidth="2"
        />
        <rect x="4" y="6" width="12" height="15" rx="3" fill={C.glass} />
        <rect x="20" y="6" width="70" height="13" rx="3" fill={C.glass} />
        <path d="M37 6V19M54 6V19M71 6V19" stroke={C.bus} strokeWidth="2.5" />
        <rect x="2" y="24" width="92" height="4" fill={C.route} />
        <circle cx="22" cy="36" r="7" fill={C.wheel} />
        <circle cx="76" cy="36" r="7" fill={C.wheel} />
      </g>
    </g>
  );
}

function Sign() {
  return (
    <g className="wm-sign">
      <rect
        x="600"
        y="318"
        width="400"
        height="100"
        rx="18"
        fill={C.sign}
        stroke="#ffffff"
        strokeWidth="7"
      />
      <text
        x="800"
        y="386"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="52"
        fontWeight="600"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        {pl.home.place.sign}
      </text>
    </g>
  );
}

/** Neighbouring towns: a few tiny houses and a name tag, decoration only. */
const TOWNS: { name: string; x: number; y: number }[] = [
  { name: "Reda", x: 640, y: 150 },
  { name: "Luzino", x: 330, y: 400 },
  { name: "Rumia", x: 1290, y: 440 },
  { name: "Gdynia", x: 1390, y: 130 },
];
const HOUSES: [number, number, string][] = [
  [-46, 6, "#f3d9c4"],
  [-12, -4, "#f6e6a8"],
  [22, 8, "#f3d9c4"],
  [52, -2, "#f6e6a8"],
];

function Towns() {
  return (
    <g>
      {TOWNS.map((t) => (
        <g key={t.name} transform={`translate(${t.x} ${t.y})`}>
          <ellipse cx="3" cy="30" rx="78" ry="9" fill="#000" opacity="0.08" />
          {HOUSES.map(([x, y, fill], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect x="-13" y="0" width="26" height="22" rx="2" fill={fill} />
              <path d="M-17 2L0 -14L17 2Z" fill="#c9694f" />
            </g>
          ))}
          <rect
            x="-70"
            y="40"
            width="140"
            height="38"
            rx="19"
            fill="#ffffff"
            opacity="0.92"
          />
          <text
            x="0"
            y="66"
            textAnchor="middle"
            fill="#1d3b31"
            fontSize="26"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            {t.name}
          </text>
        </g>
      ))}
    </g>
  );
}

export type PlaceEvent = {
  id: string;
  name: string;
  startsAt: Date;
  venueName: string;
  address: string;
  mapUrl: string | null;
};

const mapsHref = (e: PlaceEvent) =>
  e.mapUrl ??
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${e.venueName}, ${e.address}`,
  )}`;

/** Every event with its time, venue and full address, under the map. */
function EventList({ events }: { events: PlaceEvent[] }) {
  if (events.length === 0) return null;
  return (
    <ul className="relative z-10 mx-auto -mt-10 grid max-w-5xl gap-4 px-4 pb-12 sm:-mt-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
      {events.map((e) => (
        <li
          key={e.id}
          className="flex flex-col rounded-2xl border border-dwor-gold/50 bg-white/90 p-5 shadow-md backdrop-blur-sm"
        >
          <p className="text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase">
            {formatWeekday(e.startsAt)}, {formatDayMonth(e.startsAt)} ·{" "}
            <span className="tabular-nums">{formatTime(e.startsAt)}</span>
          </p>
          <h3 className="mt-1 font-display text-2xl leading-tight font-semibold italic">
            {e.name}
          </h3>
          <p className="mt-3 text-base font-semibold">{e.venueName}</p>
          <address className="text-base text-dwor-ink/80 not-italic">
            {e.address}
          </address>
          <a
            href={mapsHref(e)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-3 text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink"
          >
            {pl.home.place.showOnMap}
            <span className="sr-only"> ({e.venueName})</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function WeddingPlace({ events }: { events: PlaceEvent[] }) {
  return (
    <section
      aria-labelledby="gdzie"
      className="wm relative overflow-hidden"
      style={{ "--wm-base": MAP_BASE } as CSSProperties}
    >
      <h2 id="gdzie" className="sr-only">
        {pl.home.place.title}
      </h2>
      <InView>
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          focusable="false"
          className="wm-map block w-full"
        >
          <rect width="1600" height="900" fill={MAP_BASE} />
          <Fields />
          <Water />
          <Forests />
          <Towns />
          <path
            d={ROUTE}
            pathLength={1}
            fill="none"
            stroke={C.route}
            strokeWidth="9"
            strokeLinecap="round"
            className="wm-route"
          />
          <Sign />
          <Bus />
        </svg>
      </InView>
      <EventList events={events} />
    </section>
  );
}
