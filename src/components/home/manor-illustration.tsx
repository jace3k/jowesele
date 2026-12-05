/**
 * Flat, bright illustration of the manor house (dworek) for the landing hero,
 * simplified from a photo: white walls, a blue-grey hip roof with two chimneys
 * and "eyebrow" dormers, a wooden sunburst gable over the columned porch,
 * shuttered windows, park trees, a white fence and the oval lawn.
 *
 * Server-rendered SVG with a transparent sky (the hero's CSS gradient shows
 * through). viewBox 1600×900 with `slice` anchored to the bottom: the manor
 * (x 540–1060) stays whole on a narrow phone, the outer trees show on wider
 * screens. Only the clouds move (hero.css).
 */

const C = {
  cloud: "#ffffff",
  sun: "#fff1bf",
  treeBack: "#bfe3b0",
  treeMid: "#96cf86",
  treeFront: "#74bb68",
  trunk: "#a5825f",
  meadow: "#cfe9b4",
  gravel: "#f3e8cf",
  lawn: "#a6d98a",
  lawnLight: "#b8e39d",
  hedge: "#6fb562",
  wall: "#fffdf8",
  wallShade: "#efe7d8",
  plinth: "#e4dac6",
  roof: "#93a1b5",
  roofLight: "#a7b4c6",
  roofEdge: "#71809a",
  chimneyCap: "#e6ddcc",
  wood: "#dba36a",
  woodLine: "#c08550",
  door: "#bb7c47",
  glass: "#c3dfec",
  glassDark: "#5f6f86",
  rose: "#f07c88",
  yellow: "#ffd166",
  fence: "#ffffff",
  fenceShade: "#ddd5c4",
} as const;

type Circle = [cx: number, cy: number, r: number];

/** A tree crown as overlapping circles of one colour, over a slim trunk. */
function Tree({
  crown,
  fill,
  trunk,
}: {
  crown: Circle[];
  fill: string;
  trunk?: [x: number, top: number, width: number];
}) {
  return (
    <g>
      {trunk && (
        <rect
          x={trunk[0] - trunk[2] / 2}
          y={trunk[1]}
          width={trunk[2]}
          height={720 - trunk[1]}
          rx={trunk[2] / 2}
          fill={C.trunk}
        />
      )}
      {crown.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={fill} />
      ))}
    </g>
  );
}

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={C.cloud}>
      <rect x="-90" y="-10" width="180" height="40" rx="20" />
      <circle cx="-35" cy="-8" r="38" />
      <circle cx="25" cy="-22" r="48" />
    </g>
  );
}

/** Window with two wooden shutters and a small flower box. */
function Window({ cx, flowers }: { cx: number; flowers?: string }) {
  return (
    <g>
      <rect x={cx - 27} y="582" width="12" height="58" rx="2" fill={C.wood} />
      <rect x={cx + 15} y="582" width="12" height="58" rx="2" fill={C.wood} />
      <rect
        x={cx - 14}
        y="582"
        width="28"
        height="58"
        fill={C.glass}
        stroke={C.wall}
        strokeWidth="4"
      />
      <path
        d={`M${cx} 584V638M${cx - 13} 604H${cx + 13}`}
        stroke={C.wall}
        strokeWidth="3"
      />
      {flowers && (
        <g fill={flowers}>
          <rect
            x={cx - 20}
            y="640"
            width="40"
            height="8"
            rx="3"
            fill={C.wood}
          />
          <circle cx={cx - 12} cy="638" r="6" />
          <circle cx={cx} cy="635" r="7" />
          <circle cx={cx + 12} cy="638" r="6" />
        </g>
      )}
    </g>
  );
}

/** Rounded "eyebrow" dormer bulging out of the roof. */
function Dormer({ cx }: { cx: number }) {
  return (
    <g>
      <path
        d={`M${cx - 52} 452Q${cx} 392 ${cx + 52} 452Z`}
        fill={C.roofLight}
      />
      <path
        d={`M${cx - 22} 450Q${cx} 424 ${cx + 22} 450Z`}
        fill={C.glassDark}
        stroke={C.wall}
        strokeWidth="3"
      />
    </g>
  );
}

function Manor() {
  // Sunburst rays of the wooden gable, from the middle of its base.
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.1 + (i / 8) * 0.8);
    return `M800 526L${Math.round(800 - Math.cos(a) * 90)} ${Math.round(526 - Math.sin(a) * 90)}`;
  }).join("");

  return (
    <g>
      {/* Chimneys behind the roof ridge */}
      {[700, 862].map((x) => (
        <g key={x}>
          <rect x={x} y="282" width="44" height="60" fill={C.wall} />
          <rect
            x={x - 5}
            y="276"
            width="54"
            height="10"
            rx="2"
            fill={C.chimneyCap}
          />
        </g>
      ))}

      {/* Walls */}
      <rect x="540" y="520" width="520" height="182" fill={C.wall} />
      <rect x="540" y="520" width="520" height="16" fill={C.wallShade} />
      <rect x="536" y="692" width="528" height="14" fill={C.plinth} />

      {/* Hip roof */}
      <path d="M512 530L668 330H932L1088 530Z" fill={C.roof} />
      <rect x="506" y="522" width="588" height="12" rx="3" fill={C.roofEdge} />
      <Dormer cx={690} />
      <Dormer cx={910} />

      {/* Porch: recess, door, columns, steps */}
      <rect x="738" y="534" width="124" height="158" fill={C.wallShade} />
      <path d="M774 692V606A26 26 0 0 1 826 606V692Z" fill={C.door} />
      <path d="M800 584V692" stroke={C.woodLine} strokeWidth="3" />
      <rect x="738" y="534" width="14" height="158" fill={C.wall} />
      <rect x="848" y="534" width="14" height="158" fill={C.wall} />
      <rect x="728" y="692" width="144" height="10" rx="2" fill={C.plinth} />
      <rect x="716" y="702" width="168" height="10" rx="2" fill={C.wallShade} />

      {/* Wooden sunburst gable over the porch */}
      <path
        d="M714 532L800 448L886 532Z"
        fill={C.wood}
        stroke={C.woodLine}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <clipPath id="hm-gable">
        <path d="M720 529L800 452L880 529Z" />
      </clipPath>
      <path
        d={rays}
        stroke={C.woodLine}
        strokeWidth="3"
        clipPath="url(#hm-gable)"
      />

      {/* Windows: three left of the porch, two to the right */}
      <Window cx={580} flowers={C.rose} />
      <Window cx={642} flowers={C.yellow} />
      <Window cx={704} />
      <Window cx={922} />
      <Window cx={1006} flowers={C.rose} />
    </g>
  );
}

function Ground() {
  // Fence posts along the front of the house.
  const posts = Array.from({ length: 31 }, (_, i) => 200 + i * 40);
  return (
    <g>
      <rect y="690" width="1600" height="210" fill={C.meadow} />
      <path d="M0 732Q800 700 1600 732V900H0Z" fill={C.gravel} />

      {/* White fence */}
      <g fill={C.fence}>
        <rect x="190" y="708" width="1220" height="5" rx="2" />
        <rect x="190" y="722" width="1220" height="5" rx="2" />
        {posts.map((x) => (
          <rect key={x} x={x} y="700" width="6" height="34" rx="2" />
        ))}
      </g>
      <rect x="190" y="733" width="1220" height="3" fill={C.fenceShade} />

      {/* Oval lawn with its low hedge */}
      <ellipse cx="860" cy="880" rx="700" ry="120" fill={C.hedge} />
      <ellipse cx="860" cy="890" rx="684" ry="112" fill={C.lawn} />
      <ellipse cx="820" cy="860" rx="380" ry="40" fill={C.lawnLight} />

      {/* Round shrub at the right corner, as in the photo */}
      <g fill={C.treeFront}>
        <circle cx="1010" cy="690" r="48" />
        <circle cx="1070" cy="700" r="40" />
        <circle cx="955" cy="705" r="30" />
      </g>
    </g>
  );
}

export function ManorIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="1210" cy="210" r="64" fill={C.sun} />
      <g className="hm-cloud">
        <Cloud x={330} y={190} />
      </g>
      <g className="hm-cloud hm-cloud-slow">
        <Cloud x={1330} y={130} s={0.8} />
      </g>

      {/* Park behind the house */}
      <Tree
        fill={C.treeBack}
        crown={[
          [230, 440, 230],
          [460, 500, 160],
          [1370, 420, 240],
          [1140, 500, 160],
        ]}
      />
      <Tree
        fill={C.treeMid}
        trunk={[150, 520, 22]}
        crown={[
          [150, 430, 160],
          [40, 540, 130],
          [300, 560, 110],
        ]}
      />
      <Tree
        fill={C.treeMid}
        trunk={[1460, 510, 22]}
        crown={[
          [1460, 420, 170],
          [1580, 540, 130],
          [1300, 570, 110],
        ]}
      />

      <Ground />
      <Manor />

      {/* Framing trees at the edges, in front */}
      <Tree
        fill={C.treeFront}
        trunk={[390, 600, 18]}
        crown={[
          [390, 590, 90],
          [450, 640, 60],
        ]}
      />
      <Tree
        fill={C.treeFront}
        trunk={[1210, 600, 18]}
        crown={[
          [1210, 585, 95],
          [1150, 645, 58],
        ]}
      />

      {/* Soft fade into the page below */}
      <defs>
        <linearGradient id="hm-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#faf7f2" stopOpacity="0" />
          <stop offset="1" stopColor="#faf7f2" />
        </linearGradient>
      </defs>
      <rect y="830" width="1600" height="70" fill="url(#hm-fade)" />
    </svg>
  );
}
