/**
 * All user-facing Polish UI strings live here (no i18n library by design).
 * Code identifiers stay English; only the values are Polish.
 * Content editable by the couple (schedule, FAQ, venues…) lives in the DB, not here.
 */
export const pl = {
  meta: {
    appName: "Nasze wesele",
    appShortName: "Wesele",
    description: "Wszystko, co trzeba wiedzieć o naszym ślubie i weselu.",
  },

  nav: {
    home: "Start",
    rsvp: "Potwierdź obecność",
    plan: "Plan dnia",
    venues: "Miejsca",
    accommodation: "Noclegi",
    transport: "Dojazd",
    faq: "Pytania",
    announcements: "Aktualności",
    photos: "Zdjęcia",
    guestbook: "Księga gości",
    music: "Muzyka",
    seat: "Gdzie siedzę?",
    privacy: "Prywatność",
    menuLabel: "Menu",
    menuOpen: "Otwórz menu",
    menuClose: "Zamknij menu",
  },

  home: {
    publicLead: "Bierzemy ślub",
    scrollHint: "Przewiń",
    openInvitation: "Otwórz zaproszenie",
    yourInvitation: "Twoje zaproszenie",
    codeDialogTitle: "Otwórz zaproszenie",
    codeDialogLead:
      "Zeskanuj kod QR z zaproszenia albo wpisz kod wydrukowany pod nim.",
    enterCodeLabel: "Kod z zaproszenia",
    enterCodeSubmit: "Otwórz",
    countdownLabel: "Do ślubu zostało",
    coupleFallback: "Ola i Jacek",
    countdown: (days: number) =>
      days === 1 ? "Do ślubu został 1 dzień" : `Do ślubu zostało ${days} dni`,
    countdownUnits: {
      days: ["dzień", "dni", "dni"],
      hours: ["godzina", "godziny", "godzin"],
      minutes: ["minuta", "minuty", "minut"],
      seconds: ["sekunda", "sekundy", "sekund"],
    },
    place: {
      title: "Gdzie? W Wejherowie",
      sign: "Wejherowo",
    },
    weddingToday: "To już dziś!",
    weddingPast: "Dziękujemy, że byliście z nami!",
    codeChar: "Znak",
    codeHint: "6 znaków, litery i cyfry, wielkość liter nie ma znaczenia",
    codeInvalid:
      "Nie znaleźliśmy zaproszenia z tym kodem. Sprawdź, czy przepisano wszystkie 6 znaków.",
    rsvpPending: "Prosimy o potwierdzenie obecności",
    rsvpDone: "Dziękujemy za potwierdzenie!",
  },

  invitation: {
    invalidTitle: "Nie znaleźliśmy tego zaproszenia",
    invalidBody:
      "Link lub kod jest nieprawidłowy. Spróbuj zeskanować kod QR jeszcze raz albo skontaktuj się z nami.",
    tooManyAttempts: "Zbyt wiele prób. Spróbuj ponownie za kilka minut.",
    pageTitle: "Twoje zaproszenie",
    invitedLead: "Zaproszenie dla",
    invitedBody:
      "Z radością zapraszamy na nasz ślub i wesele. Prosimy o odpowiedź poniżej.",
  },

  rsvp: {
    title: "Potwierdzenie obecności",
    attending: "Będę",
    declined: "Nie będę",
    pending: "Brak odpowiedzi",
    deadline: (date: string) => `Prosimy o odpowiedź do ${date}.`,
    closed:
      "Termin potwierdzania obecności minął. W razie zmian prosimy o kontakt telefoniczny.",
    submit: "Wyślij odpowiedź",
    update: "Zapisz zmiany",
    saving: "Zapisywanie…",
    saved: "Dziękujemy! Twoja odpowiedź została zapisana.",
    lastSaved: (date: string) =>
      `Odpowiedź zapisana ${date}. Zmiany możesz wprowadzać do terminu.`,
    answerAll: "Zaznacz odpowiedź przy każdej osobie i każdym wydarzeniu.",
    sessionExpired:
      "Sesja wygasła. Otwórz zaproszenie ponownie, skanując kod QR.",
    preferences: "Preferencje",
    diet: "Dieta",
    diets: {
      standard: "Bez ograniczeń",
      vegetarian: "Wegetariańska",
      vegan: "Wegańska",
      gluten_free: "Bezglutenowa",
      other: "Inna (opisz niżej)",
    },
    allergies: "Alergie lub nietolerancje (opcjonalnie)",
    highChair: "Potrzebne krzesełko do karmienia",
    household: "Nocleg i dojazd",
    needsAccommodation: "Potrzebny nocleg",
    accommodationNights: "Na które noce? (np. z soboty na niedzielę)",
    transport: "Dojazd",
    transports: {
      own: "Własnym samochodem",
      bus: "Autobusem weselnym",
      need_ride: "Szukam podwózki",
      offer_ride: "Mam wolne miejsca w aucie",
    },
    rideSeats: "Ile wolnych miejsc?",
    notes: "Uwagi dla nas (opcjonalnie)",
    smsConsent:
      "Wyrażam zgodę na otrzymywanie SMS-ów z przypomnieniami i informacjami organizacyjnymi dotyczącymi wesela. Zgodę mogę wycofać w każdej chwili.",
    emailConsent: "Chcę otrzymywać e-maile z informacjami organizacyjnymi.",
  },

  photos: {
    title: "Zdjęcia",
    upload: "Dodaj zdjęcia",
    uploading: "Wysyłanie…",
    tooLarge: (mb: number) => `Plik jest za duży (maks. ${mb} MB).`,
    empty: "Nie ma jeszcze żadnych zdjęć. Bądź pierwszy!",
  },

  pwa: {
    installHint:
      "Dodaj do ekranu głównego, aby mieć plan wesela zawsze pod ręką.",
    dismiss: "Zamknij",
    offlineTitle: "Brak połączenia",
    offlineBody:
      "Wygląda na to, że nie masz zasięgu. Strony, które już odwiedziłeś, są dostępne offline.",
  },

  admin: {
    title: "Panel pary młodej",
    login: "Zaloguj się",
    logout: "Wyloguj",
    email: "E-mail",
    password: "Hasło",
    loginFailed: "Nieprawidłowy e-mail lub hasło.",
    nav: {
      dashboard: "Podsumowanie",
      invitations: "Zaproszenia",
      qr: "Kody QR",
      export: "Eksport",
      notifications: "Powiadomienia",
      announcements: "Aktualności",
      plan: "Plan dnia",
      faq: "FAQ",
      accommodation: "Noclegi",
      events: "Wydarzenia",
      photos: "Zdjęcia",
      guestbook: "Księga gości",
      music: "Muzyka",
      tables: "Stoły",
      settings: "Ustawienia",
    },
    navGroups: {
      overview: "Przegląd",
      guests: "Goście",
      content: "Treści dla gości",
      fromGuests: "Od gości",
      system: "System",
    },
    navLabel: "Nawigacja panelu",
    breadcrumbLabel: "Ścieżka",
    subtitle: "Panel administracyjny",
    guestSite: "Strona gości",
    account: "Konto",
    toggleSidebar: "Pokaż lub ukryj menu",
    skipToContent: "Przejdź do treści",
    placeholderTitle: "Sekcja w przygotowaniu",
    placeholderBody: "Ten widok pojawi się wkrótce.",
  },

  common: {
    todo: "Ta sekcja jest w przygotowaniu.",
    save: "Zapisz",
    cancel: "Anuluj",
    close: "Zamknij",
    delete: "Usuń",
    back: "Wróć",
    loading: "Ładowanie…",
    errorGeneric: "Coś poszło nie tak. Spróbuj ponownie.",
  },
} as const;
