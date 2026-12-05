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
    hasInvitation: "Masz zaproszenie? Zeskanuj kod QR",
    enterCodeLabel: "lub wpisz kod z zaproszenia",
    enterCodeSubmit: "Otwórz zaproszenie",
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
      lead: "Gdzie?",
      title: "Widzimy się w Wejherowie",
      sub: "Pomorze, niedaleko Trójmiasta",
      sign: "Wejherowo",
    },
    weddingToday: "To już dziś!",
    weddingPast: "Dziękujemy, że byliście z nami!",
    codeHint: "22 znaki, wielkość liter ma znaczenie",
    codeInvalid:
      "To nie wygląda na kod z zaproszenia. Sprawdź, czy przepisano wszystkie 22 znaki.",
    guestTitle: "Miło Cię widzieć!",
    guestLead: "Tu znajdziesz wszystko o naszym dniu.",
    rsvpPending: "Prosimy o potwierdzenie obecności",
    rsvpDone: "Dziękujemy za potwierdzenie!",
  },

  invitation: {
    invalidTitle: "Nie znaleźliśmy tego zaproszenia",
    invalidBody:
      "Link lub kod jest nieprawidłowy. Spróbuj zeskanować kod QR jeszcze raz albo skontaktuj się z nami.",
    tooManyAttempts: "Zbyt wiele prób. Spróbuj ponownie za kilka minut.",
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
    saved: "Dziękujemy! Twoja odpowiedź została zapisana.",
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
  },

  common: {
    todo: "Ta sekcja jest w przygotowaniu.",
    save: "Zapisz",
    cancel: "Anuluj",
    delete: "Usuń",
    back: "Wróć",
    loading: "Ładowanie…",
    errorGeneric: "Coś poszło nie tak. Spróbuj ponownie.",
  },
} as const;
