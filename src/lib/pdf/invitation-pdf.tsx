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
 * Printable invitation, the paper twin of /zaproszenie: an A6 landscape card
 * (148×105 mm, for a C6 or 16×11 cm envelope) on warm white, with a double
 * gold frame and flowers growing over its top-left and bottom-right corners.
 *
 * Files are read from the project root at runtime; next.config.ts traces
 * them into the standalone build (outputFileTracingIncludes).
 */

const asset = (...p: string[]) => path.join(process.cwd(), "src/assets", ...p);

const c = {
  paper: "#fbf8f1",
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

// A6 landscape in points.
const W = 419.53;
const H = 297.64;
/** Sides of the square flower sprays. */
const FLOWERS_START = 138;
const FLOWERS_END = 122;

type Flowers = { start: Buffer; end: Buffer };

let flowersPromise: Promise<Flowers> | null = null;
/** The corner flowers as PNG (react-pdf can't read WebP), at ~350 dpi. */
function loadFlowers(): Promise<Flowers> {
  const png = (name: string) =>
    sharp(asset(name)).resize(600).png({ palette: true }).toBuffer();
  flowersPromise ??= Promise.all([
    png("flowers-start.webp"),
    png("flowers-end.webp"),
  ])
    .then(([start, end]) => ({ start, end }))
    .catch((e) => {
      flowersPromise = null;
      throw e;
    });
  return flowersPromise;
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
  card: {
    // An unwrapped page is as tall as its content, so this keeps it A6.
    height: H,
    overflow: "hidden",
    paddingTop: 25,
    paddingBottom: 20,
    paddingHorizontal: 32,
    textAlign: "center",
  },
  // The flowers stay inside the page: no bleed needed, and home printers
  // don't clip them.
  flowersStart: {
    position: "absolute",
    top: 3,
    left: 3,
    width: FLOWERS_START,
    height: FLOWERS_START,
  },
  flowersEnd: {
    position: "absolute",
    right: 3,
    bottom: 3,
    width: FLOWERS_END,
    height: FLOWERS_END,
  },
  frameOuter: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    bottom: 12,
    borderWidth: 0.9,
    borderColor: c.goldLine,
    borderRadius: 2,
  },
  frameInner: {
    position: "absolute",
    top: 14.5,
    left: 14.5,
    right: 14.5,
    bottom: 14.5,
    borderWidth: 0.4,
    borderColor: c.gold,
    opacity: 0.7,
  },
  title: {
    fontFamily: western,
    fontWeight: 600,
    fontSize: 22,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
    lineHeight: 1.1,
    color: c.goldDeep,
  },
  // Side padding keeps the header clear of the top-left flowers.
  header: { paddingHorizontal: 60 },
  salutation: { fontSize: 12.5, fontStyle: "italic", lineHeight: 1.15 },
  invited: {
    fontSize: 10.5,
    fontStyle: "italic",
    color: c.moss,
    lineHeight: 1.15,
    marginTop: 1,
  },
  caps: {
    fontSize: 6.8,
    fontWeight: 500,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: c.moss,
  },
  date: {
    fontFamily: western,
    fontWeight: 600,
    fontSize: 15,
    marginTop: 1,
    letterSpacing: 0.4,
  },
  event: { marginTop: 4 },
  eventLine: { fontSize: 10, lineHeight: 1.1 },
  eventTime: { fontWeight: 600 },
  eventPlace: { fontSize: 8.2, lineHeight: 1.1, color: c.inkSoft },
  columns: { flexGrow: 1, flexDirection: "row" },
  // The QR sits under the top-left flowers, so its column ends above the
  // footer while the bottom-right flowers have the events column to grow into.
  rsvpCol: {
    width: 112,
    alignItems: "center",
    justifyContent: "flex-end",
    textAlign: "center",
  },
  whenCol: { flex: 1, paddingTop: 8, paddingRight: 4 },
  qr: { width: 60, height: 60 },
  rsvpLead: { fontSize: 8.3, fontWeight: 600, lineHeight: 1.15, marginTop: 3 },
  rsvpBody: { fontSize: 7.2, color: c.inkSoft, lineHeight: 1.2, marginTop: 1 },
  code: { fontSize: 11.5, fontWeight: 600, letterSpacing: 2.4, marginTop: 1 },
  divider: {
    width: 0.6,
    marginHorizontal: 6,
    marginTop: 12,
    marginBottom: 4,
    backgroundColor: c.goldLine,
  },
  // Clear of the bottom-right flowers.
  bottom: { paddingRight: 82, marginTop: 4 },
  contact: { fontSize: 7.2, color: c.inkSoft },
  // Long salutations and big households still have to fit one page.
  small: { fontSize: 9 },
  footerNames: { fontSize: 10, fontStyle: "italic", lineHeight: 1.2 },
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

function CoupleText({ couple }: { couple: string }) {
  const pair = splitNames(couple);
  return (
    <Text style={s.title}>
      {pair ? (
        <>
          {pair[0]}
          <Text style={{ fontSize: 13 }}>{"  i  "}</Text>
          {pair[1]}
        </>
      ) : (
        couple
      )}
    </Text>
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
type PageProps = CardProps & { flowers: Flowers };

const t = pl.invitation;
const long = (text: string, max: number) => text.length > max;
const guestLine = (inv: PrintInvitation) =>
  inv.guestNames.length ? inv.guestNames.join(", ") : inv.displayName;

/** Weekday, date and the invitation's events (times relative to the first day). */
function When({ inv, shared }: { inv: PrintInvitation; shared: Shared }) {
  const first = inv.events[0];
  const day = first?.startsAt ?? new Date(`${shared.weddingDate}T12:00:00Z`);
  const mainDay = warsawIsoDay(day);

  return (
    <>
      <Text style={s.caps}>{formatWeekday(day)}</Text>
      <Text style={s.date}>
        {first ? formatDate(first.startsAt) : formatIsoDay(shared.weddingDate)}
      </Text>

      <View style={{ marginTop: 1 }}>
        {inv.events.map((e) => (
          <View key={e.id} style={s.event} wrap={false}>
            <Text style={s.eventLine}>
              <Text style={s.eventTime}>
                {warsawIsoDay(e.startsAt) === mainDay
                  ? formatTime(e.startsAt)
                  : `${formatDayMonth(e.startsAt)}, ${formatTime(e.startsAt)}`}
              </Text>
              <Text style={{ color: "#9aa69f" }}>{"  ·  "}</Text>
              <Text style={{ fontStyle: "italic" }}>{e.name}</Text>
            </Text>
            <Text style={s.eventPlace}>
              {e.venueName}, {e.address}
            </Text>
          </View>
        ))}
        {inv.hotel && (
          <View style={s.event} wrap={false}>
            <Text style={s.eventLine}>
              <Text style={s.eventTime}>{t.hotelLabel}</Text>
              <Text style={{ color: "#9aa69f" }}>{"  ·  "}</Text>
              <Text style={{ fontStyle: "italic" }}>{inv.hotel.name}</Text>
            </Text>
            {inv.hotel.address && (
              <Text style={s.eventPlace}>{inv.hotel.address}</Text>
            )}
          </View>
        )}
      </View>
    </>
  );
}

/** "Kontakt: Ola +48 600 100 200 · Jacek +48 …" (nothing when none are set). */
function Contacts({ shared }: { shared: Shared }) {
  if (!shared.contacts.length) return null;
  return (
    <Text style={s.contact}>
      {t.print.contact}{" "}
      {shared.contacts.map((x) => `${x.name} ${x.phone}`).join("  ·  ")}
    </Text>
  );
}

function CardPage({ inv, qr, shared, flowers }: PageProps) {
  const guests = guestLine(inv);
  const many = inv.guestNames.length > 1;
  return (
    // Never wrap: react-pdf can loop forever on content that overflows a page.
    <Page size={[W, H]} style={s.page} wrap={false}>
      <View style={s.frameOuter} />
      <View style={s.frameInner} />
      {/* react-pdf's Image has no alt text: a PDF image is not a DOM image. */}
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image
        src={{ data: flowers.start, format: "png" }}
        style={s.flowersStart}
      />
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={{ data: flowers.end, format: "png" }} style={s.flowersEnd} />

      <View style={s.card}>
        <View style={s.header}>
          <CoupleText couple={shared.couple} />
          <Rule width={90} margin={3} />
          <Text style={[s.salutation, long(inv.salutation, 45) ? s.small : {}]}>
            {inv.salutation}
          </Text>
          <Text style={s.invited}>{t.invitedBody}</Text>
        </View>

        <View style={s.columns}>
          <View style={s.rsvpCol} wrap={false}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={{ data: qr, format: "png" }} style={s.qr} />
            <Text style={s.rsvpLead}>
              {shared.deadline ? t.print.rsvpBy(shared.deadline) : t.print.rsvp}
            </Text>
            <Text style={s.rsvpBody}>{t.print.scan(many)}</Text>
            <Text style={s.rsvpBody}>
              {t.print.orCode(many, shared.domain)}
            </Text>
            <Text style={s.code}>{inv.token}</Text>
          </View>

          <View style={s.divider} />

          <View style={s.whenCol}>
            <When inv={inv} shared={shared} />
          </View>
        </View>

        <View style={s.bottom} wrap={false}>
          <Text style={[s.footerNames, long(guests, 60) ? s.small : {}]}>
            <Text style={[s.caps, { fontStyle: "normal", fontSize: 6.3 }]}>
              {t.invitedLead}
            </Text>
            {"   "}
            {guests}
          </Text>
          <Contacts shared={shared} />
        </View>
      </View>
    </Page>
  );
}

/** One A6 page per invitation, in the given order. */
export async function renderInvitationsPdf(
  invitations: PrintInvitation[],
  options: {
    couple: string;
    weddingDate: string;
    rsvpDeadline: Date | null;
    contactPhones: { name: string; phone: string }[];
  },
): Promise<Buffer> {
  registerFonts();
  const [flowers, qrs] = await Promise.all([
    loadFlowers(),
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
      {invitations.map((inv, i) => (
        <CardPage
          key={inv.id}
          inv={inv}
          qr={qrs[i]!}
          flowers={flowers}
          shared={shared}
        />
      ))}
    </Document>,
  );
}
