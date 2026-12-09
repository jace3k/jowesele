import { eq, sql } from "drizzle-orm";
import { warsawIsoDay } from "@/lib/dates";
import { songKey } from "@/lib/music/normalize";
import { generateInvitationCode, generateToken } from "@/lib/tokens";
import { env } from "@/lib/env";
import { db, pgClient } from "./index";
import {
  accommodations,
  adminTasks,
  crewMembers,
  events,
  guestbookEntries,
  guestbookHearts,
  guestPreferences,
  guests,
  invitationEvents,
  invitationLogistics,
  invitationGroups,
  invitations,
  musicMoments,
  rsvpResponses,
  scheduleItemCrew,
  scheduleItems,
  settings,
  songRequests,
  songVotes,
} from "./schema";

/**
 * Local development seed with Polish sample data. DESTRUCTIVE: truncates all
 * app tables (admin accounts are kept). Refuses to run in production.
 *   pnpm db:seed
 */
if (env.NODE_ENV === "production")
  throw new Error("Refusing to seed in production");

const weddingDate = env.WEDDING_DATE ?? "2027-09-04";
/** Build a UTC Date from a Warsaw wall-clock time on a given day (CEST = UTC+2 in summer). */
const at = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+02:00`);
const nextDay = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

async function main() {
  await db.execute(sql`
    TRUNCATE invitations, invitation_groups, events, accommodations,
             photos, guestbook_entries, song_requests, music_moments, tables, notification_log, settings,
             crew_members, admin_tasks
    RESTART IDENTITY CASCADE`);

  await db.insert(settings).values({
    coupleNames: "Ola i Jacek",
    weddingDate,
    // RSVP deadline: 6 weeks before the wedding.
    rsvpDeadline: new Date(
      at(weddingDate, "23:59").getTime() - 42 * 24 * 3600 * 1000,
    ),
    contactPhones: [
      { name: "Ola", phone: "+48600100200" },
      { name: "Jacek", phone: "+48600100300" },
    ],
    siteReady: true,
    tableQrToken: generateToken(),
  });

  const [ceremony, reception, poprawiny] = await db
    .insert(events)
    .values([
      {
        slug: "slub",
        name: "Ceremonia ślubna",
        startsAt: at(weddingDate, "15:00"),
        endsAt: at(weddingDate, "16:00"),
        venueName: "Kościół św. Anny",
        address: "ul. Krakowskie Przedmieście 68, 00-322 Warszawa",
        lat: 52.2464,
        lng: 21.0145,
        description: "Prosimy o przybycie 15 minut wcześniej.",
        sortOrder: 1,
      },
      {
        slug: "wesele",
        name: "Przyjęcie weselne",
        startsAt: at(weddingDate, "17:00"),
        endsAt: at(nextDay(weddingDate), "04:00"),
        venueName: "Dwór pod Lipami",
        address: "ul. Lipowa 12, 05-500 Piaseczno",
        lat: 52.0811,
        lng: 21.0237,
        description: "Parking dla gości na terenie dworu.",
        sortOrder: 2,
      },
      {
        slug: "poprawiny",
        name: "Poprawiny",
        startsAt: at(nextDay(weddingDate), "14:00"),
        endsAt: at(nextDay(weddingDate), "20:00"),
        venueName: "Dwór pod Lipami – ogród",
        address: "ul. Lipowa 12, 05-500 Piaseczno",
        lat: 52.0811,
        lng: 21.0237,
        description: "Grill i luźna atmosfera. Strój dowolny.",
        sortOrder: 3,
      },
    ])
    .returning();
  if (!ceremony || !reception || !poprawiny)
    throw new Error("event seed failed");

  const D = weddingDate;
  const D1 = nextDay(weddingDate);
  const items = await db
    .insert(scheduleItems)
    .values([
      {
        eventId: ceremony.id,
        startsAt: at(D, "13:30"),
        title: "Przygotowania Panny Młodej",
        privateNote: "Fotograf na miejscu od 13:30, adres: ul. Kwiatowa 5.",
        visibleToGuests: false,
      },
      {
        eventId: ceremony.id,
        startsAt: at(D, "15:00"),
        title: "Ceremonia ślubna",
        location: "Kościół św. Anny",
        description: "Prosimy o zajęcie miejsc 15 minut wcześniej.",
      },
      {
        eventId: ceremony.id,
        startsAt: at(D, "16:00"),
        title: "Życzenia przed kościołem",
        location: "Przed kościołem",
      },
      {
        eventId: reception.id,
        startsAt: at(D, "17:00"),
        title: "Powitanie chlebem i solą",
        location: "Wejście do dworu",
      },
      {
        eventId: reception.id,
        startsAt: at(D, "17:30"),
        title: "Obiad",
        location: "Sala główna",
      },
      {
        eventId: reception.id,
        startsAt: at(D, "19:00"),
        title: "Pierwszy taniec",
        privateNote: "„Perfect” – Ed Sheeran, wyciszenie po 2:30.",
      },
      {
        eventId: reception.id,
        startsAt: at(D, "21:00"),
        title: "Tort weselny",
      },
      {
        eventId: reception.id,
        startsAt: at(D, "23:30"),
        title: "Rozliczenie z zespołem",
        privateNote: "Koperta u świadka, gotówka.",
        visibleToGuests: false,
      },
      {
        eventId: reception.id,
        startsAt: at(D1, "00:00"),
        title: "Oczepiny",
        privateNote: "Wodzirej prowadzi, DJ: playlista „oczepiny”.",
      },
      {
        eventId: poprawiny.id,
        startsAt: at(D1, "14:00"),
        title: "Grill w ogrodzie",
        location: "Ogród",
      },
    ])
    .returning({ id: scheduleItems.id, title: scheduleItems.title });
  const item = (title: string) => {
    const found = items.find((i) => i.title === title);
    if (!found) throw new Error(`schedule seed: ${title}`);
    return found.id;
  };

  const [dj, photographer, mc, bestMan] = await db
    .insert(crewMembers)
    .values(
      [
        { name: "Marek", role: "DJ", phone: "+48600200100", sortOrder: 1 },
        { name: "Ania", role: "Fotograf", phone: "+48600200200", sortOrder: 2 },
        {
          name: "Kasia",
          role: "Wodzirej",
          phone: "+48600200300",
          showAsContact: true,
          sortOrder: 3,
        },
        {
          name: "Bartek",
          role: "Świadek",
          phone: "+48600200400",
          sortOrder: 4,
        },
      ].map((c) => ({ ...c, token: generateToken() })),
    )
    .returning();
  if (!dj || !photographer || !mc || !bestMan)
    throw new Error("crew seed failed");
  await db.insert(scheduleItemCrew).values([
    {
      scheduleItemId: item("Przygotowania Panny Młodej"),
      crewMemberId: photographer.id,
    },
    { scheduleItemId: item("Ceremonia ślubna"), crewMemberId: photographer.id },
    { scheduleItemId: item("Pierwszy taniec"), crewMemberId: dj.id },
    { scheduleItemId: item("Pierwszy taniec"), crewMemberId: photographer.id },
    { scheduleItemId: item("Tort weselny"), crewMemberId: mc.id },
    {
      scheduleItemId: item("Rozliczenie z zespołem"),
      crewMemberId: bestMan.id,
    },
    { scheduleItemId: item("Oczepiny"), crewMemberId: dj.id },
    { scheduleItemId: item("Oczepiny"), crewMemberId: mc.id },
  ]);
  console.info("Helper links:");
  for (const c of [dj, photographer, mc, bestMan]) {
    console.info(
      `  ${`${c.name} (${c.role})`.padEnd(42)} ${env.APP_URL}/ekipa/${c.token}`,
    );
  }
  console.info("Guest links:");

  const households: {
    displayName: string;
    salutation: string;
    maxGuests: number;
    allowPlusOne?: boolean;
    poprawiny: boolean;
    group?: "bride" | "groom" | "friends";
    people: {
      firstName: string;
      lastName: string;
      isChild?: boolean;
      childAge?: number;
    }[];
  }[] = [
    {
      displayName: "Anna i Piotr Kowalscy",
      group: "bride",
      salutation: "Drodzy Anno i Piotrze",
      maxGuests: 4,
      poprawiny: true,
      people: [
        { firstName: "Anna", lastName: "Kowalska" },
        { firstName: "Piotr", lastName: "Kowalski" },
        {
          firstName: "Zosia",
          lastName: "Kowalska",
          isChild: true,
          childAge: 6,
        },
        { firstName: "Staś", lastName: "Kowalski", isChild: true, childAge: 2 },
      ],
    },
    {
      displayName: "Babcia Halina Nowak",
      group: "bride",
      salutation: "Kochana Babciu",
      maxGuests: 1,
      poprawiny: true,
      people: [{ firstName: "Halina", lastName: "Nowak" }],
    },
    {
      displayName: "Marta Wiśniewska z osobą towarzyszącą",
      group: "friends",
      salutation: "Droga Marto",
      maxGuests: 2,
      allowPlusOne: true,
      poprawiny: false,
      people: [{ firstName: "Marta", lastName: "Wiśniewska" }],
    },
    {
      displayName: "Krzysztof i Ewa Zielińscy",
      group: "groom",
      salutation: "Drodzy Krzysztofie i Ewo",
      maxGuests: 2,
      poprawiny: false,
      people: [
        { firstName: "Krzysztof", lastName: "Zieliński" },
        { firstName: "Ewa", lastName: "Zielińska" },
      ],
    },
    {
      displayName: "Tomasz Wójcik",
      salutation: "Drogi Tomku",
      maxGuests: 1,
      poprawiny: true,
      people: [{ firstName: "Tomasz", lastName: "Wójcik" }],
    },
  ];

  const seededGroups = await db
    .insert(invitationGroups)
    .values([
      { name: "Rodzina Panny Młodej", color: "rose" as const, sortOrder: 0 },
      { name: "Rodzina Pana Młodego", color: "sky" as const, sortOrder: 1 },
      { name: "Przyjaciele", color: "amber" as const, sortOrder: 2 },
    ])
    .returning({ id: invitationGroups.id });
  const groupIds = {
    bride: seededGroups[0]?.id,
    groom: seededGroups[1]?.id,
    friends: seededGroups[2]?.id,
  };

  const usedCodes = new Set<string>();
  const freshCode = () => {
    let code = generateInvitationCode();
    while (usedCodes.has(code)) code = generateInvitationCode();
    usedCodes.add(code);
    return code;
  };

  const seededInvitations: { id: string; displayName: string }[] = [];
  for (const h of households) {
    const [inv] = await db
      .insert(invitations)
      .values({
        token: freshCode(),
        displayName: h.displayName,
        salutation: h.salutation,
        maxGuests: h.maxGuests,
        allowPlusOne: h.allowPlusOne ?? false,
        groupId: h.group ? groupIds[h.group] : null,
      })
      .returning();
    if (!inv) throw new Error("invitation seed failed");
    seededInvitations.push(inv);

    await db.insert(guests).values(
      h.people.map((p, i) => ({
        invitationId: inv.id,
        firstName: p.firstName,
        lastName: p.lastName,
        isChild: p.isChild ?? false,
        childAge: p.childAge ?? null,
        sortOrder: i,
      })),
    );

    const invited = [ceremony, reception, ...(h.poprawiny ? [poprawiny] : [])];
    await db
      .insert(invitationEvents)
      .values(invited.map((e) => ({ invitationId: inv.id, eventId: e.id })));

    console.info(`  ${h.displayName.padEnd(42)} ${env.APP_URL}/g/${inv.token}`);
  }

  await db.insert(accommodations).values([
    {
      name: "Hotel Pod Lipami",
      address: "ul. Lipowa 14, 05-500 Piaseczno",
      distanceKm: 0.2,
      url: "https://example.com/hotel",
      phone: "+48 22 000 00 00",
      discountCode: "WESELE2027",
      notes: "Pula pokoi zarezerwowana do końca kwietnia.",
      sortOrder: 1,
    },
    {
      name: "Pensjonat Zacisze",
      address: "ul. Leśna 3, 05-500 Piaseczno",
      distanceKm: 2.5,
      phone: "+48 600 000 000",
      sortOrder: 2,
    },
  ]);

  await seedAnswers(seededInvitations);
  await seedGuestbook(seededInvitations);
  await seedMusic(seededInvitations);
  await seedAdminTasks();

  console.info("Seed complete.");
}

/**
 * RSVP answers for the dashboard: two households answered (one with a hotel
 * place, diets, an allergy and a long open note; one partly declining with a
 * handled note), one declined, two not answered (one opened, one never).
 */
async function seedAnswers(invs: { id: string; displayName: string }[]) {
  const [kowalscy, halina, , zielinscy, tomasz] = invs;
  if (!kowalscy || !halina || !zielinscy || !tomasz) return;
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
  const hotel = await db.query.accommodations.findFirst({
    columns: { id: true },
  });
  const firstNight = nextDay(weddingDate);

  async function answer(
    invitationId: string,
    opts: {
      attends: (firstName: string) => boolean;
      prefs?: Record<
        string,
        {
          diet?: "vegetarian" | "vegan" | "gluten_free" | "other";
          allergies?: string;
          needsHighChair?: boolean;
        }
      >;
      hotelNights?: string[];
      notes?: string;
      handled?: boolean;
      answeredDaysAgo: number;
    },
  ) {
    const invited = await db.query.invitationEvents.findMany({
      where: (ie, { eq }) => eq(ie.invitationId, invitationId),
      columns: { eventId: true },
    });
    const household = await db.query.guests.findMany({
      where: (g, { eq }) => eq(g.invitationId, invitationId),
      columns: { id: true, firstName: true },
    });
    for (const g of household) {
      const status = opts.attends(g.firstName)
        ? ("attending" as const)
        : ("declined" as const);
      await db
        .insert(rsvpResponses)
        .values(
          invited.map((e) => ({ guestId: g.id, eventId: e.eventId, status })),
        );
      const p = opts.prefs?.[g.firstName];
      await db.insert(guestPreferences).values({
        guestId: g.id,
        diet: p?.diet ?? "standard",
        allergies: p?.allergies ?? null,
        needsHighChair: p?.needsHighChair ?? false,
      });
    }
    const answeredAt = daysAgo(opts.answeredDaysAgo);
    await db.insert(invitationLogistics).values({
      invitationId,
      needsAccommodation: !!opts.hotelNights,
      accommodationNights: opts.hotelNights?.join(",") ?? null,
      notes: opts.notes ?? null,
      notesUpdatedAt: opts.notes ? answeredAt : null,
      notesHandledAt: opts.handled ? daysAgo(1) : null,
    });
    await db
      .update(invitations)
      .set({
        rsvpSubmittedAt: answeredAt,
        lastOpenedAt: answeredAt,
        openCount: 3,
      })
      .where(eq(invitations.id, invitationId));
  }

  await answer(kowalscy.id, {
    attends: () => true,
    prefs: {
      Anna: { allergies: "Orzechy włoskie i laskowe" },
      Zosia: { diet: "vegetarian" },
      Staś: { needsHighChair: true },
    },
    hotelNights: [weddingDate, firstNight],
    notes:
      "Czy Staś może spać z nami w pokoju? Potrzebujemy łóżeczka.\n\n" +
      "Zosia nie je mięsa & ryb, a menu dla dzieci <do 10 lat> " +
      "chętnie zobaczymy wcześniej. Dojedziemy dopiero w sobotę rano, " +
      "bo w piątek pracujemy do późna.",
    answeredDaysAgo: 4,
  });
  if (hotel) {
    await db
      .update(invitations)
      .set({ accommodationId: hotel.id })
      .where(eq(invitations.id, kowalscy.id));
  }
  await answer(zielinscy.id, {
    attends: (name) => name !== "Ewa",
    prefs: { Krzysztof: { diet: "gluten_free" } },
    hotelNights: [weddingDate],
    notes: "Czy przy sali jest parking?",
    handled: true,
    answeredDaysAgo: 9,
  });
  await answer(tomasz.id, {
    attends: () => false,
    notes: "Bardzo przepraszam, w tym terminie jestem za granicą.",
    answeredDaysAgo: 2,
  });

  // Not answered: Halina opened the link twice and left a phone number.
  await db
    .update(invitations)
    .set({ lastOpenedAt: daysAgo(6), openCount: 2 })
    .where(eq(invitations.id, halina.id));
  await db
    .update(guests)
    .set({ phoneE164: "+48600123456" })
    .where(eq(guests.invitationId, halina.id));
}

/** The couple's own tasks: one overdue, one due today, one done. */
async function seedAdminTasks() {
  const today = warsawIsoDay(new Date());
  const shift = (n: number) =>
    new Date(Date.parse(`${today}T12:00:00Z`) + n * 86_400_000)
      .toISOString()
      .slice(0, 10);
  await db.insert(adminTasks).values([
    { title: "Potwierdzić degustację tortu", dueOn: shift(-2) },
    { title: "Wysłać DJ-owi listę piosenek", dueOn: today },
    { title: "Zamówić winietki", dueOn: shift(10) },
    { title: "Zarezerwować fotografa", doneAt: new Date() },
  ]);
}

/** A few guestbook entries in every state: approved, pinned, pending, flagged, capsule. */
async function seedGuestbook(invs: { id: string; displayName: string }[]) {
  const [a, b, c, d] = invs;
  if (!a || !b || !c || !d) return;
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
  const entries = await db
    .insert(guestbookEntries)
    .values([
      {
        invitationId: a.id,
        authorName: a.displayName,
        prompt: "wish",
        message:
          "Życzymy Wam, żeby każdy dzień był choć trochę tak piękny jak ten. Dużo śmiechu, cierpliwości i wspólnych podróży!",
        signature:
          "M60 140L90 90L120 140L150 90L180 140M220 120L260 120L300 100",
        status: "approved" as const,
        pinned: true,
        approvedAt: daysAgo(2),
        coupleReply: "Dziękujemy! Do zobaczenia na parkiecie :)",
        repliedAt: daysAgo(1),
        createdAt: daysAgo(3),
      },
      {
        invitationId: b.id,
        authorName: "Marta",
        prompt: "advice",
        message:
          "Nasza rada na wspólne życie: nigdy nie kłóćcie się o to, kto zmywa. Kupcie zmywarkę.",
        status: "approved" as const,
        approvedAt: daysAgo(1),
        createdAt: daysAgo(2),
      },
      {
        invitationId: c.id,
        authorName: "Krzysztof i Ewa",
        prompt: "memory",
        message:
          "Pamiętam, jak pierwszy raz przyprowadziłeś Olę na niedzielny obiad. Wiedzieliśmy od razu!",
        status: "pending" as const,
        createdAt: daysAgo(0.2),
      },
      {
        source: "table" as const,
        authorName: "Stolik nr 5",
        message:
          "Najlepsze wesele na świecie, ale DJ niech puści coś szybszego!",
        status: "pending" as const,
        flagged: false,
        createdAt: daysAgo(0.1),
      },
      {
        invitationId: d.id,
        authorName: d.displayName,
        prompt: "future",
        message:
          "Za 10 lat widzę Was w domu z ogrodem, z psem i z trójką dzieci. Sprawdzimy?",
        status: "pending" as const,
        sealedUntil: `${Number(weddingDate.slice(0, 4)) + 1}${weddingDate.slice(4)}`,
        createdAt: daysAgo(1),
      },
    ])
    .returning({ id: guestbookEntries.id });
  const [first, second] = entries;
  if (first && second) {
    await db.insert(guestbookHearts).values([
      { entryId: first.id, invitationId: b.id },
      { entryId: first.id, invitationId: c.id },
      { entryId: second.id, invitationId: a.id },
    ]);
  }
}

/** Music: key moments (one surprise), guest requests with votes, a duplicate pair, must-play and do-not-play. */
async function seedMusic(invs: { id: string; displayName: string }[]) {
  const [a, b, c, d, e] = invs;
  if (!a || !b || !c || !d || !e) return;
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

  await db.insert(musicMoments).values([
    {
      position: 0,
      label: "Wejście pary młodej",
      title: "Can't Help Falling in Love",
      artist: "Elvis Presley",
      linkPlatform: "spotify" as const,
      linkId: "44AyOl4qVkzS48vBsbNXaC",
    },
    {
      position: 1,
      label: "Pierwszy taniec",
      title: "Perfect",
      artist: "Ed Sheeran",
      note: "Wersja z orkiestrą, od początku",
      surprise: true,
    },
    {
      position: 2,
      label: "Krojenie tortu",
      title: "Sugar",
      artist: "Maroon 5",
    },
    { position: 3, label: "Ostatnia piosenka" },
  ]);

  const song = (
    title: string,
    artist: string | null,
    extra: Partial<typeof songRequests.$inferInsert> = {},
  ) => ({ title, artist, normalizedKey: songKey(title, artist), ...extra });

  const rows = await db
    .insert(songRequests)
    .values([
      song("Dancing Queen", "ABBA", {
        invitationId: a.id,
        linkPlatform: "spotify" as const,
        linkId: "0GjEhVFGZW8afUYGChu3Rr",
        dedication: "Dla Babci Zosi, która tańczy najlepiej!",
        djStatus: "planned" as const,
        createdAt: daysAgo(5),
      }),
      song("Dancing Queen (Remastered)", "Abba", {
        invitationId: c.id,
        createdAt: daysAgo(2),
      }),
      song("Przez twe oczy zielone", "Akcent", {
        invitationId: b.id,
        linkPlatform: "youtube" as const,
        linkId: "DI0lYKcGvuA",
        createdAt: daysAgo(4),
      }),
      song("Mr. Brightside", "The Killers", {
        invitationId: d.id,
        djStatus: "played" as const,
        createdAt: daysAgo(3),
      }),
      song("Sweet Caroline", "Neil Diamond", {
        invitationId: e.id,
        dedication: "Dla wszystkich ze stołu przy oknie",
        createdAt: daysAgo(1),
      }),
      song("Jolka, Jolka pamiętasz", "Budka Suflera", {
        source: "table" as const,
        requesterName: "Kasia ze stołu 4",
        status: "pending" as const,
        createdAt: daysAgo(0.1),
      }),
      song("September", "Earth, Wind & Fire", {
        source: "admin" as const,
        kind: "must_play" as const,
        linkPlatform: "tidal" as const,
        linkId: "1971434",
      }),
      song("Macarena", "Los del Río", {
        invitationId: d.id,
        kind: "do_not_play" as const,
        createdAt: daysAgo(2),
      }),
    ])
    .returning({ id: songRequests.id });
  const [queen, queen2, akcent, brightside, caroline] = rows;
  if (!queen || !queen2 || !akcent || !brightside || !caroline) return;
  // Requesters vote for their own request; others add votes.
  await db.insert(songVotes).values([
    { requestId: queen.id, invitationId: a.id },
    { requestId: queen.id, invitationId: b.id },
    { requestId: queen.id, invitationId: e.id },
    { requestId: queen2.id, invitationId: c.id },
    { requestId: akcent.id, invitationId: b.id },
    { requestId: akcent.id, invitationId: c.id },
    { requestId: brightside.id, invitationId: d.id },
    { requestId: caroline.id, invitationId: e.id },
  ]);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pgClient.end());
