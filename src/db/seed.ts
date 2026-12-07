import { sql } from "drizzle-orm";
import { generateInvitationCode, generateToken } from "@/lib/tokens";
import { env } from "@/lib/env";
import { db, pgClient } from "./index";
import {
  accommodations,
  announcements,
  crewMembers,
  events,
  faqItems,
  guests,
  invitationEvents,
  invitations,
  scheduleItemCrew,
  scheduleItems,
  settings,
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
    TRUNCATE invitations, events, faq_items, accommodations, announcements,
             photos, guestbook_entries, song_requests, tables, notification_log, settings,
             crew_members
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
    people: {
      firstName: string;
      lastName: string;
      isChild?: boolean;
      childAge?: number;
    }[];
  }[] = [
    {
      displayName: "Anna i Piotr Kowalscy",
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
      salutation: "Kochana Babciu",
      maxGuests: 1,
      poprawiny: true,
      people: [{ firstName: "Halina", lastName: "Nowak" }],
    },
    {
      displayName: "Marta Wiśniewska z osobą towarzyszącą",
      salutation: "Droga Marto",
      maxGuests: 2,
      allowPlusOne: true,
      poprawiny: false,
      people: [{ firstName: "Marta", lastName: "Wiśniewska" }],
    },
    {
      displayName: "Krzysztof i Ewa Zielińscy",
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

  const usedCodes = new Set<string>();
  const freshCode = () => {
    let code = generateInvitationCode();
    while (usedCodes.has(code)) code = generateInvitationCode();
    usedCodes.add(code);
    return code;
  };

  for (const h of households) {
    const [inv] = await db
      .insert(invitations)
      .values({
        token: freshCode(),
        displayName: h.displayName,
        salutation: h.salutation,
        maxGuests: h.maxGuests,
        allowPlusOne: h.allowPlusOne ?? false,
      })
      .returning();
    if (!inv) throw new Error("invitation seed failed");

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

  await db.insert(faqItems).values([
    {
      question: "Jaki obowiązuje dress code?",
      answer:
        "Elegancko, ale wygodnie – wesele odbywa się częściowo w ogrodzie.",
      sortOrder: 1,
    },
    {
      question: "Czy możemy przyjść z dziećmi?",
      answer:
        "Oczywiście! Dzieci wymienione na zaproszeniu są serdecznie mile widziane.",
      sortOrder: 2,
    },
    {
      question: "Co z prezentami?",
      answer: "Zamiast kwiatów prosimy o książkę z dedykacją lub kopertę.",
      sortOrder: 3,
    },
    {
      question: "Czy będzie transport?",
      answer:
        "Tak, autokar z kościoła na salę o 16:15 oraz kursy powrotne o 1:00 i 3:00.",
      sortOrder: 4,
    },
  ]);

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

  await db.insert(announcements).values({
    title: "Witajcie na naszej stronie!",
    body: "Tutaj znajdziecie wszystkie informacje o ślubie i weselu. Prosimy o potwierdzenie obecności.",
    publishedAt: new Date(),
    pinned: true,
  });

  console.info("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pgClient.end());
