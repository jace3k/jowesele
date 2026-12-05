import "server-only";
import path from "node:path";
import {
  Defs,
  Document,
  Font,
  Image,
  LinearGradient,
  Page,
  Polygon,
  Rect,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import sharp from "sharp";
import { pl } from "@/content/pl";
import type { PrintInvitation } from "@/lib/admin/invitation-print";
import {
  formatDate,
  formatDayMonth,
  formatIsoDay,
  formatTime,
  formatWeekday,
  warsawIsoDay,
} from "@/lib/dates";
import { env } from "@/lib/env";
import { formatPhone } from "@/lib/phone";
import { invitationUrl, qrPng } from "@/lib/qr";

/*
 * Printable invitation (A5 portrait), the paper twin of /zaproszenie: the
 * couple's names in gold Rye letters on weathered boards above a warm-white
 * card with a double gold frame. "paper" drops the boards for home printers
 * (no full-bleed ink): the whole page becomes the card.
 *
 * Files are read from the project root at runtime; next.config.ts traces
 * them into the standalone build (outputFileTracingIncludes).
 */

export type PdfBackground = "wood" | "paper";
/**
 * a5: portrait 148×210 mm. a6: landscape 148×105 mm, the card for a C6 or
 * 16×11 cm envelope; its layout runs in two columns.
 */
export type PdfSize = "a5" | "a6";

const asset = (...p: string[]) => path.join(process.cwd(), "src/assets", ...p);

const c = {
  paper: "#fbf8f1",
  paperUnder: "#f2ecdf",
  ink: "#1d3b31",
  inkSoft: "#3f5a50",
  moss: "#3d6b55",
  gold: "#d8b462",
  goldLine: "#cfae6a",
  goldDeep: "#9a6d1c",
};

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "Garamond",
    fonts: [
      { src: asset("fonts/EBGaramond-Regular.ttf") },
      { src: asset("fonts/EBGaramond-Italic.ttf"), fontStyle: "italic" },
      { src: asset("fonts/EBGaramond-Medium.ttf"), fontWeight: 500 },
      { src: asset("fonts/EBGaramond-SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "Rye", src: asset("fonts/Rye-Regular.ttf") });
  // Polish text: never hyphenate (the default rules are English).
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

// Page sizes in points (A6 landscape is A5 cut in half).
const W = 419.53;
const pageHeight: Record<PdfSize, number> = { a5: 595.28, a6: 297.64 };

let woodPromise: Promise<Buffer> | null = null;
/** The boards tile at ~150 dpi under the same warm light and vignette as the page. */
function woodBackground(): Promise<Buffer> {
  woodPromise ??= (async () => {
    const w = 1240;
    const h = 1760;
    const tile = await sharp(asset("wood-planks.webp")).resize(900).toBuffer();
    const light = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
        <defs>
          <radialGradient id="l" cx="50%" cy="10%" r="60%">
            <stop offset="0" stop-color="#ffecc8" stop-opacity="0.28"/>
            <stop offset="1" stop-color="#ffecc8" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="v" cx="50%" cy="45%" r="75%">
            <stop offset="0.55" stop-color="#19120a" stop-opacity="0"/>
            <stop offset="1" stop-color="#19120a" stop-opacity="0.32"/>
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#l)"/>
        <rect width="100%" height="100%" fill="url(#v)"/>
      </svg>`,
    );
    return sharp({
      create: { width: w, height: h, channels: 3, background: "#a69c8e" },
    })
      .composite([{ input: tile, tile: true }, { input: light }])
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer();
  })().catch((e) => {
    woodPromise = null;
    throw e;
  });
  return woodPromise;
}

/**
 * Rye has no ś, ę, ą, ć, ź, ż: those glyphs fall back to EB Garamond
 * SemiBold (the web page falls back the same way, to Georgia).
 */
const western = ["Rye", "Garamond"];

const s = StyleSheet.create({
  page: {
    fontFamily: "Garamond",
    color: c.ink,
    backgroundColor: c.paper,
    position: "relative",
  },
  fill: { position: "absolute", top: 0, left: 0, width: W, objectFit: "cover" },
  title: {
    fontFamily: western,
    fontWeight: 600,
    fontSize: 34,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
    lineHeight: 1.1,
  },
  layer: { position: "absolute", left: 0, right: 0 },
  card: {
    position: "relative",
    flexGrow: 1,
    backgroundColor: c.paper,
    borderRadius: 4,
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 30,
    textAlign: "center",
  },
  underSheet: {
    position: "absolute",
    top: 6,
    left: 3,
    right: 3,
    bottom: -4,
    backgroundColor: c.paperUnder,
    borderRadius: 4,
    transform: "rotate(-2deg)",
  },
  frameOuter: {
    position: "absolute",
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderWidth: 0.9,
    borderColor: c.goldLine,
    borderRadius: 2,
  },
  frameInner: {
    position: "absolute",
    top: 11.5,
    left: 11.5,
    right: 11.5,
    bottom: 11.5,
    borderWidth: 0.4,
    borderColor: c.gold,
    opacity: 0.7,
  },
  salutation: { fontSize: 16, fontStyle: "italic", lineHeight: 1.25 },
  caps: {
    fontSize: 8.5,
    fontWeight: 500,
    letterSpacing: 1.9,
    textTransform: "uppercase",
    color: c.moss,
  },
  date: {
    fontFamily: western,
    fontWeight: 600,
    fontSize: 21,
    marginTop: 4,
    letterSpacing: 0.4,
  },
  event: { marginTop: 8 },
  eventLine: { fontSize: 13, lineHeight: 1.1 },
  eventTime: { fontWeight: 600 },
  eventPlace: { fontSize: 10.5, lineHeight: 1.1, color: c.inkSoft },
  rsvp: {
    flexDirection: "row",
    alignItems: "center",
    textAlign: "left",
    marginTop: 4,
  },
  qr: { width: 82, height: 82, marginRight: 12 },
  rsvpLead: { fontSize: 11.5, fontWeight: 600, lineHeight: 1.25 },
  rsvpBody: { fontSize: 9.5, color: c.inkSoft, lineHeight: 1.3, marginTop: 3 },
  code: {
    fontSize: 15,
    fontWeight: 600,
    letterSpacing: 3,
    marginTop: 1,
    color: c.ink,
  },
  footer: {
    marginTop: 11,
    paddingTop: 8,
    borderTopWidth: 0.6,
    borderTopColor: c.goldLine,
  },
  contact: {
    fontSize: 9.5,
    color: c.inkSoft,
    textAlign: "center",
    marginTop: 8,
  },
  footerLead: { fontSize: 7.5, letterSpacing: 1.8, color: c.inkSoft },
  footerNames: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 2,
    lineHeight: 1.25,
  },
});

/** A6 landscape overrides: smaller type, the RSVP block as a right column. */
const s6 = StyleSheet.create({
  frameOuter: { top: 6, left: 6, right: 6, bottom: 6 },
  frameInner: { top: 8.5, left: 8.5, right: 8.5, bottom: 8.5 },
  salutation: { fontSize: 12, lineHeight: 1.15 },
  caps: { fontSize: 6.8, letterSpacing: 1.4 },
  date: { fontSize: 14, marginTop: 1 },
  event: { marginTop: 4 },
  eventLine: { fontSize: 9.5 },
  eventPlace: { fontSize: 7.8 },
  divider: {
    width: 0.6,
    marginHorizontal: 12,
    marginVertical: 4,
    backgroundColor: c.goldLine,
  },
  rsvpCol: {
    width: 104,
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },
  qr: { width: 58, height: 58 },
  rsvpLead: { fontSize: 8.3, fontWeight: 600, lineHeight: 1.15, marginTop: 4 },
  rsvpBody: { fontSize: 7.2, color: c.inkSoft, lineHeight: 1.2, marginTop: 2 },
  code: { fontSize: 11.5, fontWeight: 600, letterSpacing: 2.4, marginTop: 1 },
  footer: {
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 0.6,
    borderTopColor: c.goldLine,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "baseline",
  },
  contact: { fontSize: 7.2, marginTop: 3 },
  footerLead: { fontSize: 6.3, letterSpacing: 1.4, marginRight: 6 },
  footerNames: { fontSize: 9.5, fontStyle: "italic" },
});

/** Thin gold rule with a small diamond (the web card's .inv-rule). */
function Rule({
  width = 110,
  margin = 9,
}: {
  width?: number;
  margin?: number;
}) {
  const mid = width / 2;
  return (
    <Svg
      width={width}
      height={8}
      style={{ marginVertical: margin, alignSelf: "center" }}
    >
      <Defs>
        <LinearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={c.gold} stopOpacity={0} />
          <Stop offset="0.3" stopColor={c.gold} />
          <Stop offset="0.7" stopColor={c.gold} />
          <Stop offset="1" stopColor={c.gold} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={3.6} width={width} height={0.8} fill="url(#rule)" />
      <Polygon
        points={`${mid},0.6 ${mid + 3.4},4 ${mid},7.4 ${mid - 3.4},4`}
        fill={c.paper}
        stroke={c.gold}
        strokeWidth={0.8}
      />
    </Svg>
  );
}

function splitNames(names: string): [string, string] | null {
  const parts = names.trim().split(/\s+i\s+/);
  return parts.length === 2 && parts[0] && parts[1]
    ? [parts[0], parts[1]]
    : null;
}

function CoupleText({
  couple,
  color,
  size = 34,
}: {
  couple: string;
  color: string;
  size?: number;
}) {
  const pair = splitNames(couple);
  return (
    <Text style={[s.title, { color, fontSize: size }]}>
      {pair ? (
        <>
          {pair[0]}
          <Text style={{ fontSize: size * 0.6 }}>{"  i  "}</Text>
          {pair[1]}
        </>
      ) : (
        couple
      )}
    </Text>
  );
}

/** Gold letters on the boards: a cast shadow and a dark bevel under a gold face. */
function GoldTitle({ couple, size = 34 }: { couple: string; size?: number }) {
  const k = size / 34;
  return (
    <View style={{ position: "relative" }}>
      <View style={[s.layer, { top: 3 * k, opacity: 0.45 }]}>
        <CoupleText couple={couple} color="#0f0a05" size={size} />
      </View>
      <View style={[s.layer, { top: 1.2 * k }]}>
        <CoupleText couple={couple} color="#4a3104" size={size} />
      </View>
      <CoupleText couple={couple} color="#e3b650" size={size} />
    </View>
  );
}

type Shared = {
  couple: string;
  /** YYYY-MM-DD fallback when an invitation has no events. */
  weddingDate: string;
  deadline: string | null;
  domain: string;
  /** Contact numbers, already formatted for display. */
  contacts: { name: string; phone: string }[];
};

type CardProps = { inv: PrintInvitation; qr: Buffer; shared: Shared };

const t = pl.invitation;
const guestLine = (inv: PrintInvitation) =>
  inv.guestNames.length ? inv.guestNames.join(", ") : inv.displayName;

/** Weekday, date and the invitation's events (times relative to the first day). */
function When({
  inv,
  shared,
  compact = false,
}: {
  inv: PrintInvitation;
  shared: Shared;
  compact?: boolean;
}) {
  const first = inv.events[0];
  const day = first?.startsAt ?? new Date(`${shared.weddingDate}T12:00:00Z`);
  const mainDay = warsawIsoDay(day);
  const st = compact ? s6 : null;

  return (
    <>
      <Text style={[s.caps, st?.caps ?? {}]}>{formatWeekday(day)}</Text>
      <Text style={[s.date, st?.date ?? {}]}>
        {first ? formatDate(first.startsAt) : formatIsoDay(shared.weddingDate)}
      </Text>

      <View style={{ marginTop: compact ? 1 : 4 }}>
        {inv.events.map((e) => (
          <View key={e.id} style={[s.event, st?.event ?? {}]} wrap={false}>
            <Text style={[s.eventLine, st?.eventLine ?? {}]}>
              <Text style={s.eventTime}>
                {warsawIsoDay(e.startsAt) === mainDay
                  ? formatTime(e.startsAt)
                  : `${formatDayMonth(e.startsAt)}, ${formatTime(e.startsAt)}`}
              </Text>
              <Text style={{ color: "#9aa69f" }}>{"  ·  "}</Text>
              <Text style={{ fontStyle: "italic" }}>{e.name}</Text>
            </Text>
            <Text style={[s.eventPlace, st?.eventPlace ?? {}]}>
              {e.venueName}, {e.address}
            </Text>
          </View>
        ))}
        {inv.hotel && (
          <View style={[s.event, st?.event ?? {}]} wrap={false}>
            <Text style={[s.eventLine, st?.eventLine ?? {}]}>
              <Text style={s.eventTime}>{t.hotelLabel}</Text>
              <Text style={{ color: "#9aa69f" }}>{"  ·  "}</Text>
              <Text style={{ fontStyle: "italic" }}>{inv.hotel.name}</Text>
            </Text>
            {inv.hotel.address && (
              <Text style={[s.eventPlace, st?.eventPlace ?? {}]}>
                {inv.hotel.address}
              </Text>
            )}
          </View>
        )}
      </View>
    </>
  );
}

/** "Kontakt: Ola +48 600 100 200 · Jacek +48 …" (nothing when none are set). */
function Contacts({ shared, compact }: { shared: Shared; compact?: boolean }) {
  if (!shared.contacts.length) return null;
  return (
    <Text style={compact ? [s.contact, s6.contact] : s.contact}>
      {t.print.contact}{" "}
      {shared.contacts.map((x) => `${x.name} ${x.phone}`).join("  ·  ")}
    </Text>
  );
}

/** A5: one centred column. */
function CardContent({ inv, qr, shared }: CardProps) {
  const many = inv.guestNames.length > 1;
  return (
    <View style={{ flexGrow: 1 }}>
      <Text style={s.salutation}>{inv.salutation}</Text>
      <Text style={[s.caps, { marginTop: 3 }]}>{t.invitedBody}</Text>

      <Rule />
      <When inv={inv} shared={shared} />

      <View style={{ flexGrow: 1 }} />
      <Rule width={70} margin={8} />

      <View style={s.rsvp} wrap={false}>
        {/* react-pdf's Image has no alt text: a PDF image is not a DOM image. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={{ data: qr, format: "png" }} style={s.qr} />
        <View style={{ flex: 1 }}>
          <Text style={s.rsvpLead}>
            {shared.deadline ? t.print.rsvpBy(shared.deadline) : t.print.rsvp}
          </Text>
          <Text style={s.rsvpBody}>{t.print.scan(many)}</Text>
          <Text style={s.rsvpBody}>{t.print.orCode(many, shared.domain)}</Text>
          <Text style={s.code}>{inv.token}</Text>
        </View>
      </View>

      <Contacts shared={shared} />

      <View style={s.footer} wrap={false}>
        <Text style={[s.caps, s.footerLead]}>{t.invitedLead}</Text>
        <Text style={s.footerNames}>{guestLine(inv)}</Text>
      </View>
    </View>
  );
}

/** A6 landscape: date and events on the left, the RSVP column on the right. */
function WideCardContent({ inv, qr, shared }: CardProps) {
  const many = inv.guestNames.length > 1;
  return (
    <View style={{ flexGrow: 1 }}>
      <Text style={[s.salutation, s6.salutation]}>{inv.salutation}</Text>
      <Text style={[s.caps, s6.caps, { marginTop: 1 }]}>{t.invitedBody}</Text>
      <Rule width={80} margin={4} />
      <View style={{ flexGrow: 1, flexDirection: "row" }}>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <When inv={inv} shared={shared} compact />
        </View>

        <View style={s6.divider} />

        <View style={s6.rsvpCol} wrap={false}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={{ data: qr, format: "png" }} style={s6.qr} />
          <Text style={s6.rsvpLead}>
            {shared.deadline ? t.print.rsvpBy(shared.deadline) : t.print.rsvp}
          </Text>
          <Text style={s6.rsvpBody}>{t.print.scanShort(many)}</Text>
          <Text style={[s6.rsvpBody, { marginTop: 1 }]}>
            {t.print.orCode(many, shared.domain)}
          </Text>
          <Text style={s6.code}>{inv.token}</Text>
        </View>
      </View>

      <Contacts shared={shared} compact />

      <View style={s6.footer} wrap={false}>
        <Text style={[s.caps, s.footerLead, s6.footerLead]}>
          {t.invitedLead}
        </Text>
        <Text style={s6.footerNames}>{guestLine(inv)}</Text>
      </View>
    </View>
  );
}

function Frame({ size }: { size: PdfSize }) {
  const small = size === "a6";
  return (
    <>
      <View style={[s.frameOuter, small ? s6.frameOuter : {}]} />
      <View style={[s.frameInner, small ? s6.frameInner : {}]} />
    </>
  );
}

/** Per-size page geometry (points). */
const layout = {
  a5: {
    title: 34,
    woodPad: { paddingHorizontal: 26, paddingBottom: 24 },
    titlePad: { paddingTop: 26, paddingBottom: 14 },
    card: {},
    paperCard: { margin: 14, paddingTop: 30, paddingHorizontal: 34 },
    paperRule: 8,
  },
  a6: {
    title: 20,
    woodPad: { paddingHorizontal: 14, paddingBottom: 12 },
    titlePad: { paddingTop: 11, paddingBottom: 6 },
    card: { paddingTop: 15, paddingBottom: 13, paddingHorizontal: 22 },
    paperCard: {
      margin: 8,
      paddingTop: 15,
      paddingBottom: 13,
      paddingHorizontal: 24,
    },
    paperRule: 2,
  },
} as const;

type PageProps = CardProps & { size: PdfSize };

const Content = ({ size, ...props }: PageProps) =>
  size === "a6" ? <WideCardContent {...props} /> : <CardContent {...props} />;

function WoodPage({ wood, ...props }: PageProps & { wood: Buffer }) {
  const l = layout[props.size];
  return (
    <Page size={[W, pageHeight[props.size]]} style={s.page}>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image
        src={{ data: wood, format: "jpg" }}
        style={[s.fill, { height: pageHeight[props.size] }]}
        fixed
      />
      <View style={{ flexGrow: 1, ...l.woodPad }}>
        <View style={l.titlePad}>
          <GoldTitle couple={props.shared.couple} size={l.title} />
        </View>
        <View style={{ flexGrow: 1, position: "relative" }}>
          <View style={s.underSheet} />
          <View style={[s.card, l.card]}>
            <Frame size={props.size} />
            <Content {...props} />
          </View>
        </View>
      </View>
    </Page>
  );
}

function PaperPage(props: PageProps) {
  const l = layout[props.size];
  return (
    <Page size={[W, pageHeight[props.size]]} style={s.page}>
      <View style={[s.card, l.paperCard]}>
        <Frame size={props.size} />
        <CoupleText
          couple={props.shared.couple}
          color={c.goldDeep}
          size={l.title}
        />
        <Rule width={90} margin={l.paperRule} />
        <Content {...props} />
      </View>
    </Page>
  );
}

/** One page (A5 or A6) per invitation, in the given order. */
export async function renderInvitationsPdf(
  invitations: PrintInvitation[],
  options: {
    background: PdfBackground;
    size: PdfSize;
    couple: string;
    weddingDate: string;
    rsvpDeadline: Date | null;
    contactPhones: { name: string; phone: string }[];
  },
): Promise<Buffer> {
  registerFonts();
  const [wood, qrs] = await Promise.all([
    options.background === "wood" ? woodBackground() : null,
    Promise.all(
      invitations.map((inv) =>
        qrPng(invitationUrl(inv.token), 360, {
          dark: c.ink,
          light: c.paper,
          margin: 1,
        }),
      ),
    ),
  ]);
  const shared: Shared = {
    couple: options.couple,
    weddingDate: options.weddingDate,
    // Non-breaking spaces keep "8 maja 2027" on one line.
    deadline: options.rsvpDeadline
      ? formatDate(options.rsvpDeadline).replace(/ /g, "\u00a0")
      : null,
    domain: env.DOMAIN,
    contacts: options.contactPhones.map(({ name, phone }) => ({
      name,
      // Non-breaking spaces keep a number on one line.
      phone: formatPhone(phone).replace(/ /g, "\u00a0"),
    })),
  };

  return renderToBuffer(
    <Document
      title={`${pl.invitation.pageTitle}: ${options.couple}`}
      author={options.couple}
      language="pl"
    >
      {invitations.map((inv, i) =>
        wood ? (
          <WoodPage
            key={inv.id}
            inv={inv}
            qr={qrs[i]!}
            wood={wood}
            shared={shared}
            size={options.size}
          />
        ) : (
          <PaperPage
            key={inv.id}
            inv={inv}
            qr={qrs[i]!}
            shared={shared}
            size={options.size}
          />
        ),
      )}
    </Document>,
  );
}
