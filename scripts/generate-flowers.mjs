// Draws the invitation's corner flowers (web card and printed PDF):
//   pnpm flowers:generate   ->  src/assets/flowers-{start,end}.webp
// Dev-only: the SVG relies on turbulence filters, so Chromium (playwright-core)
// rasterises it with a transparent background. Seeded, so reruns are identical.
import { chromium } from "playwright-core";
import sharp from "sharp";

const SIZE = 1000;

const mulberry = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Petal palettes: [tip, middle, heart].
const blush = ["#fbe6dd", "#f0bdb0", "#cf7f78"];
const apricot = ["#fdebd2", "#f6c896", "#d98f5a"];
const rose = ["#f3c5bb", "#dd8f86", "#a94f55"];
const ivory = ["#fff6e6", "#f8e6c8", "#dfb981"];
// Leaves: [light, dark].
const greens = [
  ["#a9bd9c", "#5f8168"],
  ["#8faa8a", "#3d6b55"],
  ["#bccbb0", "#7f9a80"],
];

function draw(rnd, compose) {
  const defs = [];
  let id = 0;
  const between = (a, b) => a + rnd() * (b - a);
  const f = (n) => n.toFixed(1);
  const gradient = (stops, attrs) => {
    const name = `g${id++}`;
    defs.push(
      `<linearGradient id="${name}" ${attrs}>${stops
        .map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`)
        .join("")}</linearGradient>`,
    );
    return `url(#${name})`;
  };

  /** One ruffled petal growing upwards from the origin. */
  function petal(len, wid, [tip, mid, heart], angle) {
    const w = wid * between(0.9, 1.1);
    const l = len * between(0.92, 1.08);
    const n = between(0.9, 0.99); // how deep the notch in the tip goes
    const d =
      `M0 0C${f(-w * 0.45)} ${f(-l * 0.1)} ${f(-w * 0.8)} ${f(-l * 0.72)} ${f(-w * 0.42)} ${f(-l * 0.95)}` +
      `C${f(-w * 0.28)} ${f(-l * 1.05)} ${f(-w * 0.1)} ${f(-l * 1.02)} 0 ${f(-l * n)}` +
      `C${f(w * 0.12)} ${f(-l * 1.04)} ${f(w * 0.3)} ${f(-l * 1.03)} ${f(w * 0.44)} ${f(-l * 0.93)}` +
      `C${f(w * 0.8)} ${f(-l * 0.7)} ${f(w * 0.45)} ${f(-l * 0.1)} 0 0Z`;
    const fill = gradient(
      [
        [0, tip],
        [between(0.4, 0.55), mid],
        [1, heart],
      ],
      `x1="${f(between(0.3, 0.7))}" y1="0" x2="0.5" y2="1"`,
    );
    const veins = [-0.28, -0.1, 0.1, 0.28]
      .map(
        (v) =>
          `<path d="M0 ${f(-l * 0.2)}Q${f(w * v * 0.9)} ${f(-l * 0.55)} ${f(w * v * 1.1)} ${f(-l * 0.84)}"/>`,
      )
      .join("");
    return (
      `<g transform="rotate(${f(angle)})">` +
      `<path d="${d}" fill="${fill}" stroke="${heart}" stroke-opacity=".32" stroke-width="1.4"/>` +
      `<g fill="none" stroke="${heart}" stroke-opacity=".16" stroke-width="1.3">${veins}</g></g>`
    );
  }

  const ring = (count, len, wid, palette, offset) =>
    `<g filter="url(#shade)">${Array.from({ length: count }, (_, i) =>
      petal(len, wid, palette, offset + (360 / count) * i + between(-9, 9)),
    ).join("")}</g>`;

  const stamens = (count, r, col) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + between(-0.2, 0.2);
      const d = r * between(0.55, 1.05);
      const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
      return (
        `<path d="M0 0L${f(x)} ${f(y)}" stroke="${col}" stroke-opacity=".55" stroke-width="1.3"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * between(0.07, 0.12))}" fill="${col}"/>`
      );
    }).join("");

  const at = (x, y, body, rot = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">${body}</g>`;

  /** Full garden peony: four rings, deeper towards the gold heart. */
  const peony = (x, y, r, p) =>
    at(
      x,
      y,
      ring(8, r, r * 0.62, p, between(0, 45)) +
        ring(7, r * 0.78, r * 0.55, p, between(0, 50)) +
        ring(6, r * 0.57, r * 0.46, p, between(0, 60)) +
        ring(5, r * 0.38, r * 0.36, p, between(0, 70)) +
        stamens(22, r * 0.17, "#c8963e"),
    );

  /** Open meadow flower with a gold eye. */
  const daisy = (x, y, r, p) =>
    at(
      x,
      y,
      ring(7, r, r * 0.6, p, between(0, 50)) +
        `<circle r="${f(r * 0.17)}" fill="#b9822f"/>` +
        stamens(18, r * 0.32, "#d3a348"),
    );

  /** Closed bud on a calyx, pointing along `rot`. */
  const bud = (x, y, r, p, rot) =>
    at(
      x,
      y,
      [-20, 20, 0].map((a) => petal(r, r * 0.6, p, a)).join("") +
        [-38, 38, 0]
          .map(
            (a) =>
              `<path transform="rotate(${a})" d="M0 ${f(r * 0.1)}Q${f(-r * 0.2)} ${f(-r * 0.25)} 0 ${f(-r * 0.5)}Q${f(r * 0.2)} ${f(-r * 0.25)} 0 ${f(r * 0.1)}Z" fill="#64836a"/>`,
          )
          .join(""),
      rot,
    );

  function leaf(x, y, len, wid, rot) {
    const [light, dark] = greens[Math.floor(rnd() * greens.length)];
    const fill = gradient(
      [
        [0, light],
        [1, dark],
      ],
      `x1="0" y1="0" x2="1" y2="1"`,
    );
    const side = (s) =>
      `M0 0C${f(s * wid)} ${f(-len * 0.25)} ${f(s * wid * 0.85)} ${f(-len * 0.7)} 0 ${f(-len)}`;
    return at(
      x,
      y,
      `<path d="${side(-1)}C${f(wid * 0.85)} ${f(-len * 0.7)} ${f(wid)} ${f(-len * 0.25)} 0 0Z" fill="${fill}" fill-opacity=".94"/>` +
        `<path d="${side(1)}Q${f(wid * 0.15)} ${f(-len * 0.5)} 0 0Z" fill="${dark}" fill-opacity=".28"/>` +
        `<path d="M0 0Q${f(wid * 0.12)} ${f(-len * 0.5)} 0 ${f(-len * 0.96)}" fill="none" stroke="#f4f1df" stroke-opacity=".5" stroke-width="1.4"/>`,
      rot,
    );
  }

  /** A stem (quadratic curve) with paired leaves shrinking to its tip. */
  function branch([x0, y0], [cx, cy], [x1, y1], opts = {}) {
    const { pairs = 7, size = 92, round = 0.2, from = 0.28 } = opts;
    let out = `<path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="#6d8468" stroke-width="3.2" stroke-linecap="round"/>`;
    const point = (t) => {
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
      const dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
      return [x, y, (Math.atan2(dy, dx) * 180) / Math.PI + 90];
    };
    for (let i = 0; i < pairs; i++) {
      const t = from + ((1 - from) * i) / pairs;
      const k = 1 - 0.5 * (i / pairs);
      for (const s of [-1, 1]) {
        const [x, y, a] = point(Math.min(1, t + (s > 0 ? 0.035 : 0)));
        const len = size * k * between(0.85, 1.12);
        const rot = a + s * (52 + between(-9, 9));
        out += leaf(f(x), f(y), len, len * round, f(rot));
      }
    }
    const [x, y, a] = point(1);
    return out + leaf(f(x), f(y), size * 0.55, size * 0.55 * round, f(a));
  }

  /** Fine stem with berries: the airy ends of the spray. */
  function berries([x0, y0], [cx, cy], [x1, y1], col, n = 7) {
    let out = `<path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="#8a9a78" stroke-width="2.2"/>`;
    for (let i = 0; i < n; i++) {
      const t = 0.5 + (0.5 * i) / (n - 1);
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const [bx, by] = [x + between(-26, 26), y + between(-26, 26)];
      const r = between(6, 10);
      out +=
        `<path d="M${f(x)} ${f(y)}L${f(bx)} ${f(by)}" stroke="#8a9a78" stroke-width="1.8"/>` +
        `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(r)}" fill="${col}"/>` +
        `<circle cx="${f(bx - r * 0.3)}" cy="${f(by - r * 0.3)}" r="${f(r * 0.28)}" fill="#fff" fill-opacity=".6"/>`;
    }
    return out;
  }

  const body = compose({ peony, daisy, bud, leaf, branch, berries }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
<defs>${defs.join("")}
<filter id="paint" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency=".009 .013" numOctaves="4" seed="9"/>
  <feColorMatrix values="0 0 0 0 1  0 0 0 0 .985  0 0 0 0 .94  0 0 0 1.5 -.62" result="wash"/>
  <feComposite in="wash" in2="d" operator="in" result="w"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="w"/></feMerge>
</filter>
<filter id="shade" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feDropShadow dx="0" dy="2" stdDeviation="5" flood-color="#7a3f38" flood-opacity=".26"/>
</filter></defs>
<g filter="url(#paint)">${body}</g></svg>`;
}

// Both sprays are drawn growing out of the top-left corner; "end" is then
// turned by 180° for the bottom-right one.
const start = draw(mulberry(11), (a) => [
  a.branch([300, 210], [560, 60], [930, 92], { pairs: 8 }),
  a.branch([210, 300], [62, 560], [84, 930], { pairs: 8 }),
  a.branch([300, 300], [430, 400], [560, 440], {
    pairs: 4,
    size: 100,
    round: 0.34,
  }),
  a.berries([380, 220], [600, 200], [800, 215], "#c9715f"),
  a.berries([230, 400], [225, 620], [240, 770], "#c8963e"),
  a.leaf(430, 110, 110, 24, 20),
  a.leaf(110, 430, 110, 24, -110),
  a.leaf(150, 130, 130, 34, -45),
  a.daisy(400, 385, 78, ivory),
  a.peony(490, 190, 122, apricot),
  a.peony(175, 480, 118, rose),
  a.daisy(150, 655, 58, ivory),
  a.bud(690, 120, 58, rose, 70),
  a.bud(110, 800, 52, apricot, 165),
  a.peony(260, 250, 178, blush),
]);
const end = draw(mulberry(29), (a) => [
  a.branch([300, 210], [560, 70], [930, 80], { pairs: 8 }),
  a.branch([210, 300], [70, 560], [98, 930], { pairs: 8 }),
  a.branch([300, 300], [400, 420], [430, 560], {
    pairs: 4,
    size: 100,
    round: 0.34,
  }),
  a.berries([380, 220], [600, 210], [770, 235], "#c8963e"),
  a.berries([230, 400], [235, 620], [215, 800], "#c9715f"),
  a.leaf(420, 110, 120, 26, 30),
  a.leaf(150, 130, 130, 34, -45),
  a.daisy(385, 400, 72, ivory),
  a.peony(480, 180, 112, rose),
  a.peony(180, 470, 124, blush),
  a.daisy(640, 150, 60, ivory),
  a.bud(760, 95, 50, apricot, 85),
  a.bud(105, 690, 60, rose, 175),
  a.peony(255, 250, 170, apricot),
]);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
for (const [name, svg, turn] of [
  ["start", start, 0],
  ["end", end, 180],
]) {
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  const png = await page.screenshot({ omitBackground: true });
  const file = `src/assets/flowers-${name}.webp`;
  const out = await sharp(png).rotate(turn).webp({ quality: 84 }).toFile(file);
  console.log(file, out.size);
}
await browser.close();
