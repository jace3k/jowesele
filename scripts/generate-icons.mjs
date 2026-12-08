// Generates the PWA icons, apple-touch-icon and favicon from one vector design:
// two interlocking gold rings on the forest-green brand colour.
//
//   pnpm icons:generate
//
// Writes public/icons/*.png and src/app/favicon.ico (all committed). Re-run it
// after changing the design below. Uses sharp, already a dependency.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const ICONS_DIR = path.join(ROOT, "public/icons");

// Brand colours (globals.css --color-dwor-*).
const FOREST = "#1a463d";
const GOLD = "#d8b462";
const GOLD_SOFT = "#e9cf8a";

/**
 * The design on a 512×512 canvas.
 * - `scale`: ring size around the centre (1 = rings span ~60% of the width,
 *   which keeps them inside the 80% maskable safe zone).
 * - `stroke`: ring thickness in canvas units (thicker for tiny favicons).
 * - `radius`: corner radius of the background (0 = full bleed, for maskable
 *   and Apple icons, which the OS masks itself).
 */
function svg({ scale = 1, stroke = 26, radius = 0 }) {
  const r = 92;
  const cy = 256;
  const left = 256 - 50;
  const right = 256 + 50;
  // Arc of the left ring over its upper crossing with the right ring, drawn
  // last so the rings look interlocked (left passes over right at the top,
  // under it at the bottom).
  const at = (deg) => {
    const a = (deg * Math.PI) / 180;
    return `${(left + r * Math.cos(a)).toFixed(2)} ${(cy - r * Math.sin(a)).toFixed(2)}`;
  };
  const arc = (from, to) => `M ${at(from)} A ${r} ${r} 0 0 1 ${at(to)}`;
  // The forest-coloured gap must end clear of the right ring (it touches it
  // between ~36° and ~81°); the gold overlay runs a little longer than the gap
  // so no anti-aliased seam shows where the two meet.
  const gapArc = arc(86, 30);
  const goldArc = arc(92, 24);
  const gap = stroke + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${FOREST}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)" fill="none">
    <circle cx="${left}" cy="${cy}" r="${r}" stroke="${GOLD}" stroke-width="${stroke}"/>
    <circle cx="${right}" cy="${cy}" r="${r}" stroke="${GOLD_SOFT}" stroke-width="${stroke}"/>
    <path d="${gapArc}" stroke="${FOREST}" stroke-width="${gap}"/>
    <path d="${goldArc}" stroke="${GOLD}" stroke-width="${stroke}"/>
  </g>
</svg>`;
}

function png(design, size) {
  return sharp(Buffer.from(svg(design)), { density: 72 * (size / 512) * 4 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Packs PNG images into one .ico (PNG-in-ICO, supported by all browsers). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // width
    e.writeUInt8(size >= 256 ? 0 : size, 1); // height
    e.writeUInt8(0, 2); // palette colours
    e.writeUInt8(0, 3); // reserved
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const ROUNDED = { radius: 112 };
const FULL_BLEED = { radius: 0 };
// Favicons: bigger rings and thicker strokes so they survive 16px.
const TINY = { radius: 96, scale: 1.3, stroke: 40 };

const outputs = [
  ["public/icons/icon-192.png", ROUNDED, 192],
  ["public/icons/icon-512.png", ROUNDED, 512],
  ["public/icons/icon-maskable-512.png", FULL_BLEED, 512],
  ["public/icons/apple-touch-icon.png", FULL_BLEED, 180],
];

await mkdir(ICONS_DIR, { recursive: true });
for (const [file, design, size] of outputs) {
  await writeFile(path.join(ROOT, file), await png(design, size));
  console.log(`wrote ${file}`);
}

const favicon = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await png(TINY, size) })),
);
await writeFile(path.join(ROOT, "src/app/favicon.ico"), ico(favicon));
console.log("wrote src/app/favicon.ico");
