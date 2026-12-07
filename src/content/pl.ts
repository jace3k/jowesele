/**
 * All user-facing Polish UI strings live here (no i18n library by design).
 * Code identifiers stay English; only the values are Polish.
 * Content editable by the couple (schedule, venues, accommodation…) lives in the DB, not here.
 */

import { plural } from "@/lib/plural";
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
    venues: "Miejsca i dojazd",
    accommodation: "Noclegi",
    photos: "Zdjęcia",
    guestbook: "Księga gości",
    music: "Muzyka",
    seat: "Gdzie siedzę?",
    privacy: "Prywatność",
    menuLabel: "Menu",
    menuOpen: "Otwórz menu",
    menuClose: "Zamknij menu",
  },

  comingSoon: {
    lead: "Bierzemy ślub",
    body: "Wszystkie szczegóły pojawią się już wkrótce. Zajrzyj tu znowu!",
    adminNotice:
      "Gość widzi teraz tylko ekran „wkrótce”. Włącz stronę w ustawieniach, gdy będzie gotowa.",
    adminLink: "Ustawienia",
  },
  home: {
    publicLead: "Bierzemy ślub",
    scrollHint: "Przewiń",
    openInvitation: "Mam zaproszenie",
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
      showOnMap: "Pokaż na mapie",
    },
    weddingToday: "To już dziś!",
    weddingPast: "Dziękujemy, że byliście z nami!",
    codeChar: "Znak",
    codeHint: "6 znaków, litery i cyfry, wielkość liter nie ma znaczenia",
    codeInvalid: "Nie znaleźliśmy takiego kodu.",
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
    /** Quiet button under the household's names: forget this invitation on the device. */
    openAnother: "Otwórz inne zaproszenie",
    invitedBody: "z radością zapraszamy na nasz ślub i wesele",
    /** Label of the hotel line under the events (hotel chosen by the couple per invitation). */
    hotelLabel: "Nocleg",
    /** The printed card (PDF from the admin panel); plural forms for households. */
    print: {
      /** Lead-in of the couple's phone numbers at the bottom of the card. */
      contact: "Kontakt:",
      rsvpBy: (date: string) => `Prosimy o potwierdzenie obecności do ${date}`,
      rsvp: "Prosimy o potwierdzenie obecności",
      scan: (many: boolean) =>
        many
          ? "Zeskanujcie kod aparatem telefonu. Znajdziecie tam też plan dnia, dojazd i noclegi."
          : "Zeskanuj kod aparatem telefonu. Znajdziesz tam też plan dnia, dojazd i noclegi.",
      /** The small (A6) card's shorter line. */
      scanShort: (many: boolean) =>
        many ? "Zeskanujcie kod telefonem." : "Zeskanuj kod telefonem.",
      orCode: (many: boolean, domain: string) =>
        many
          ? `Albo wejdźcie na ${domain} i wpiszcie kod:`
          : `Albo wejdź na ${domain} i wpisz kod:`,
    },
    /** The answer on the invitation card; plural forms for households. */
    question: (many: boolean) =>
      many ? "Czy będziecie z nami?" : "Czy będziesz z nami?",
    accept: (many: boolean) => (many ? "Będziemy" : "Będę"),
    decline: (many: boolean) => (many ? "Nie będziemy" : "Nie będę"),
    attendingThanks: "Dziękujemy! Do zobaczenia.",
    declinedNote: (many: boolean) =>
      many
        ? "Szkoda, że nie będzie Was z nami. Gdyby coś się zmieniło, wystarczy zmienić odpowiedź."
        : "Szkoda, że nie będzie Cię z nami. Gdyby coś się zmieniło, wystarczy zmienić odpowiedź.",
    tilesHint: "Dotknij osoby, aby ustawić dietę, wydarzenia i nocleg",
    dietTitle: (name: string) => `Dieta: ${name}`,
    diets: {
      standard: "Bez ograniczeń",
      vegetarian: "Wegetariańska",
      vegan: "Wegańska",
      gluten_free: "Bezglutenowa",
      other: "Inna",
    },
    dietOtherHint: "Napisz nam o niej w uwagach",
    changeGuest: (name: string) => `Zmień ustawienia: ${name}`,
    wizard: {
      steps: {
        name: "Osoba",
        diet: "Dieta",
        events: "Wydarzenia",
        hotel: "Nocleg",
      },
      stepsLabel: "Kroki",
      back: "Wstecz",
      next: "Dalej",
      done: "Gotowe",
      allEvents: "Wszystkie wydarzenia",
      noEvents: "Bez wydarzeń",
      eventsLead: (name: string) => `Na co przyjdzie: ${name}?`,
      eventsKeepOne:
        "Aby odmówić całkowicie, wybierz „Nie będę” na zaproszeniu.",
      hotelLead: "Czy potrzebujecie noclegu?",
      hotelShared: "Odpowiedź dotyczy całego zaproszenia.",
      hotelNo: "Nie, nocleg niepotrzebny",
      hotelYes: "Tak, potrzebny nocleg",
      nightsLead: "Które noce?",
      /** Indexed by Date#getUTCDay (0 = Sunday). */
      weekdaysShort: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"],
      /** "z …" (genitive) and "na …" (accusative), by getUTCDay. */
      weekdaysFrom: [
        "niedzieli",
        "poniedziałku",
        "wtorku",
        "środy",
        "czwartku",
        "piątku",
        "soboty",
      ],
      weekdaysTo: [
        "niedzielę",
        "poniedziałek",
        "wtorek",
        "środę",
        "czwartek",
        "piątek",
        "sobotę",
      ],
      nightLabel: (from: string, to: string) => `Noc z ${from} na ${to}`,
      yes: "tak",
      no: "nie",
      hotelTileYes: "Nocleg: tak",
      hotelTileNo: "Nocleg: nie",
    },
    plusOne: {
      title: "Osoba towarzysząca",
      addHint: "Dodaj, jeśli przyjdziesz z kimś",
      badge: "osoba towarzysząca",
      lead: (many: boolean) =>
        many
          ? "Z kim przyjdziecie? Wystarczy imię."
          : "Z kim przyjdziesz? Wystarczy imię.",
      firstName: "Imię",
      lastName: "Nazwisko (opcjonalnie)",
      nameRequired: "Podaj imię osoby towarzyszącej.",
      save: "Zapisz",
      remove: (many: boolean) =>
        many
          ? "Przyjdziemy bez osoby towarzyszącej"
          : "Przyjdę bez osoby towarzyszącej",
    },
    notesLabel: "Coś jeszcze, o czym powinniśmy wiedzieć?",
    notesPlaceholder:
      "np. alergia na orzechy, potrzebny nocleg z soboty na niedzielę, krzesełko dla dziecka, dojedziemy dopiero na wesele…",
    saveNotes: "Zapisz",
    notesSaved: "Zapisane. Dziękujemy!",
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
    lead: "Podzielcie się zdjęciami z naszego dnia. Każde ujęcie jest dla nas cenne, także to nieostre.",
    upload: "Dodaj zdjęcia",
    uploadHint: "Możesz wybrać wiele zdjęć naraz.",
    maxSize: (mb: number) => `Maks. ${mb} MB na zdjęcie.`,
    uploading: "Wysyłanie…",
    uploadingCount: (done: number, total: number) =>
      `Wysłano ${done} z ${total}`,
    captionLabel: "Podpis pod zdjęciami (opcjonalnie)",
    captionPlaceholder: "np. Ania i Tomek",
    tooLarge: (mb: number) => `Plik jest za duży (maks. ${mb} MB).`,
    invalidType: "To nie jest zdjęcie (JPG, PNG, WEBP lub HEIC).",
    rateLimited: "Za dużo zdjęć naraz. Odczekaj chwilę i spróbuj ponownie.",
    uploadDisabled: "Wgrywanie zdjęć jest teraz wyłączone.",
    uploadFailed: "Nie udało się wysłać. Spróbuj ponownie.",
    sessionExpired: "Sesja wygasła. Zeskanuj kod QR jeszcze raz.",
    statusQueued: "Czeka",
    statusDone: "Wysłane",
    retry: "Ponów",
    clearDone: "Ukryj listę",
    afterUpload: "Dziękujemy! Zdjęcia pojawią się w galerii za kilka chwil.",
    processing: "Przygotowujemy zdjęcie…",
    empty: "Nie ma jeszcze żadnych zdjęć. Bądź pierwszy!",
    emptyOwn: "Nie dodałeś jeszcze żadnych zdjęć.",
    count: (n: number) => `${n} ${plural(n, ["zdjęcie", "zdjęcia", "zdjęć"])}`,
    galleryPrivate:
      "Galeria wszystkich zdjęć otworzy się później. Tymczasem widzisz tylko zdjęcia dodane przez Ciebie.",
    galleryPrivateTable:
      "Galeria wszystkich zdjęć otworzy się później. Dziękujemy za każde zdjęcie!",
    galleryLabel: "Galeria zdjęć",
    openPhoto: (i: number, by: string | null) =>
      by ? `Zdjęcie ${i} od: ${by}` : `Zdjęcie ${i}`,
    loadMore: "Pokaż więcej",
    viewer: {
      label: "Podgląd zdjęcia",
      prev: "Poprzednie zdjęcie",
      next: "Następne zdjęcie",
      close: "Zamknij podgląd",
      download: "Pobierz",
      delete: "Usuń moje zdjęcie",
      deleteConfirm: "Na pewno usunąć to zdjęcie? Tego nie da się cofnąć.",
      deleted: "Zdjęcie usunięte.",
      position: (i: number, n: number) => `${i} z ${n}`,
      by: (name: string) => `Dodane przez: ${name}`,
    },
  },

  guestbook: {
    title: "Księga gości",
    lead: "Zostawcie nam kilka słów: życzenia, radę na wspólne życie albo wspomnienie. Przeczytamy każde.",
    disabled: "Księga gości jest teraz zamknięta. Zajrzyj tu później!",
    tableDisabled:
      "Wpisy z kodu QR stołów są wyłączone. Użyj kodu ze swojego zaproszenia.",
    formTitle: "Napisz do nas",
    nameLabel: "Podpis",
    nameHint: "Jak mamy Was zapamiętać, np. „Ciocia Basia z Kubą”.",
    namePlaceholder: "np. Ania i Tomek",
    promptsLabel: "Nie wiesz, od czego zacząć? Wybierz temat:",
    prompts: {
      wish: { label: "Życzenia", starter: "Życzymy Wam " },
      advice: {
        label: "Rada na wspólne życie",
        starter: "Nasza rada na wspólne życie: ",
      },
      memory: {
        label: "Wspólne wspomnienie",
        starter: "Pamiętam, jak ",
      },
      future: {
        label: "Za 10 lat",
        starter: "Za 10 lat widzę Was, jak ",
      },
      song: {
        label: "Piosenka dla Was",
        starter: "Ta piosenka zawsze będzie mi się kojarzyć z Wami: ",
      },
    },
    messageLabel: "Wpis",
    messagePlaceholder: "Kochani…",
    charsLeft: (n: number) =>
      `Zostało ${n} ${plural(n, ["znak", "znaki", "znaków"])}`,
    signatureLabel: "Podpis odręczny (opcjonalnie)",
    signatureHint: "Narysuj palcem lub myszką.",
    signatureClear: "Wyczyść podpis",
    signatureAria: "Pole do odręcznego podpisu",
    signatureAlt: (name: string) => `Odręczny podpis: ${name}`,
    capsuleLabel: "Kapsuła czasu",
    capsuleHint: (date: string) =>
      `Para młoda przeczyta ten wpis dopiero w pierwszą rocznicę ślubu, ${date}. Nie pojawi się w księdze dla innych gości.`,
    submit: "Wpisz się do księgi",
    submitting: "Wysyłanie…",
    thanksPending:
      "Dziękujemy! Wpis pojawi się w księdze, gdy para młoda go przeczyta.",
    thanksPublished: "Dziękujemy! Twój wpis jest już w księdze.",
    thanksCapsule: "Dziękujemy! Wpis trafił do kapsuły czasu.",
    writeAnother: "Napisz kolejny wpis",
    limitReached: (n: number) =>
      `Możesz dodać najwyżej ${n} wpisów. Dziękujemy za każdy z nich!`,
    rateLimited: "Za dużo wpisów naraz. Odczekaj chwilę i spróbuj ponownie.",
    sessionExpired: "Sesja wygasła. Zeskanuj kod QR jeszcze raz.",
    saveFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    fixFields: "Popraw zaznaczone pola.",
    ownTitle: "Twoje wpisy",
    status: {
      pending: "Czeka na przeczytanie",
      approved: "W księdze",
      hidden: "Ukryty przez parę młodą",
      capsule: (date: string) => `Kapsuła czasu: otwarcie ${date}`,
    },
    edit: "Edytuj",
    editTitle: "Edytuj wpis",
    save: "Zapisz zmiany",
    cancel: "Anuluj",
    delete: "Usuń",
    deleteConfirm: "Na pewno usunąć ten wpis? Tego nie da się cofnąć.",
    deleted: "Wpis usunięty.",
    saved: "Zapisano zmiany.",
    wallTitle: "Wpisy gości",
    wallCount: (n: number) => `${n} ${plural(n, ["wpis", "wpisy", "wpisów"])}`,
    wallPrivate:
      "Wpisy innych gości zobaczysz później. Tymczasem widzisz tylko swoje.",
    empty: "Księga czeka na pierwszy wpis. Może Twój?",
    pinned: "Wyróżniony przez parę młodą",
    coupleReply: "Odpowiedź pary młodej",
    heart: (name: string) => `Polub wpis: ${name}`,
    unheart: (name: string) => `Cofnij polubienie: ${name}`,
    hearts: (n: number) =>
      `${n} ${plural(n, ["polubienie", "polubienia", "polubień"])}`,
    loadMore: "Pokaż więcej wpisów",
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
      notifications: "Powiadomienia",
      plan: "Plan dnia",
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
    settings: {
      description:
        "Dane pary, termin odpowiedzi, kontakt na zaproszeniu i funkcje dla gości.",
      saved: "Zapisano.",
      save: "Zapisz ustawienia",
      saving: "Zapisywanie…",
      saveFailed: "Popraw zaznaczone pola.",
      couple: "Para i termin",
      coupleNames: "Imiona pary",
      weddingDate: "Data ślubu",
      rsvpDeadline: "Termin potwierdzenia obecności",
      rsvpDeadlineHint:
        "Czas warszawski. Zostaw puste, aby nie ustawiać terminu.",
      contacts: "Kontakt na zaproszeniu",
      contactsHint:
        "Numery drukowane na zaproszeniu (PDF). Puste wiersze są pomijane.",
      contactName: "Imię",
      contactPhone: "Telefon",
      addContact: "Dodaj numer",
      removeContact: (n: number) => `Usuń numer ${n}`,
      siteReadyTitle: "Strona dla gości",
      siteReadyHint:
        "Gdy wyłączone, goście widzą tylko imiona pary i informację, że szczegóły pojawią się wkrótce. Po zalogowaniu jako administrator zawsze widzisz całą stronę.",
      siteReady: "Strona gotowa, pokaż gościom wszystkie szczegóły",
      features: "Funkcje dla gości",
      photoUpload: "Wgrywanie zdjęć",
      guestbook: "Księga gości",
      guestbookModeration: "Wpisy w księdze czekają na zatwierdzenie",
      guestbookPublic: "Wpisy w księdze widoczne dla wszystkich gości",
      guestbookTableWriting: "Wpisy do księgi z kodu QR stołów",
      galleryPublic: "Galeria widoczna dla gości",
      seating: "Plan stołów widoczny dla gości",
      tableQr: "Kod QR stołów",
      tableQrHint:
        "Wspólny kod z dnia wesela (wgrywanie zdjęć). Wygenerowanie nowego unieważnia wydrukowany kod.",
      regenerate: "Wygeneruj nowy kod",
      regenerateTitle: "Wygenerować nowy kod QR stołów?",
      regenerateBody:
        "Wydrukowane kody przestaną działać. Trzeba będzie wydrukować nowe.",
      cancel: "Anuluj",
      confirm: "Wygeneruj",
    },
    navLabel: "Nawigacja panelu",
    breadcrumbLabel: "Ścieżka",
    subtitle: "Panel administracyjny",
    guestSite: "Strona gości",
    account: "Konto",
    theme: {
      label: "Motyw",
      system: "Systemowy",
      light: "Jasny",
      dark: "Ciemny",
    },
    toggleSidebar: "Pokaż lub ukryj menu",
    skipToContent: "Przejdź do treści",
    autosave: {
      saved: "Zapisano zmiany",
      invalid: "Nie zapisano: popraw zaznaczone pola.",
    },
    placeholderTitle: "Sekcja w przygotowaniu",
    placeholderBody: "Ten widok pojawi się wkrótce.",
    photos: {
      description:
        "Zdjęcia od gości pojawiają się w galerii od razu po przetworzeniu. Ukryj te, których nie chcecie pokazywać.",
      stats: {
        visible: "Widoczne",
        hidden: "Ukryte",
        processing: "W przetwarzaniu",
        failed: "Błędy",
        size: "Oryginały na dysku",
      },
      filters: {
        label: "Filtr zdjęć",
        visible: "Widoczne",
        hidden: "Ukryte",
        issues: "Przetwarzane i błędy",
        all: "Wszystkie",
      },
      upload: "Dodaj zdjęcia",
      zip: "Pobierz ZIP",
      zipVisible: "Widoczne zdjęcia (oryginały)",
      zipAll: "Wszystkie zdjęcia, także ukryte",
      zipHint:
        "Pełna jakość, z danymi EXIF. Duże archiwum może pobierać się kilka minut.",
      empty: "Brak zdjęć w tym widoku.",
      emptyAll:
        "Goście nie dodali jeszcze żadnych zdjęć. Wydrukuj kod QR stołów, aby ułatwić im wgrywanie w dniu wesela.",
      select: (label: string) => `Zaznacz: ${label}`,
      selectAll: "Zaznacz wszystkie na stronie",
      selected: (n: number) => `Zaznaczono: ${n}`,
      clearSelection: "Odznacz",
      hide: "Ukryj",
      unhide: "Przywróć",
      delete: "Usuń",
      retry: "Przetwórz ponownie",
      preview: "Podgląd",
      original: "Pobierz oryginał",
      actions: "Akcje zdjęcia",
      deleteTitle: (n: number) =>
        n === 1 ? "Usunąć zdjęcie?" : `Usunąć zdjęcia (${n})?`,
      deleteBody:
        "Pliki zostaną trwale usunięte z serwera, także oryginały. Tego nie da się cofnąć. Jeśli chcesz tylko schować zdjęcie przed gośćmi, użyj „Ukryj”.",
      cancel: "Anuluj",
      done: "Zapisano zmiany",
      statusLabels: {
        processing: "Przetwarzanie",
        ready: "Widoczne",
        failed: "Błąd",
        hidden: "Ukryte",
      },
      fromTable: "Kod stołów",
      page: (p: number, n: number) => `Strona ${p} z ${n}`,
      prevPage: "Poprzednia strona",
      nextPage: "Następna strona",
      qr: {
        title: "Kod QR stołów",
        body: "Postaw go na stołach w dniu wesela: każdy zeskanuje go telefonem i od razu doda zdjęcia, bez osobistego zaproszenia.",
        download: "Pobierz PNG do druku",
        copy: "Kopiuj link",
        copied: "Skopiowano link",
        manage: "Nowy kod w ustawieniach",
        alt: "Kod QR prowadzący do wgrywania zdjęć",
      },
      settingsOff: {
        upload: "Wgrywanie zdjęć przez gości jest wyłączone.",
        gallery:
          "Galeria jest ukryta przed gośćmi: każdy widzi tylko swoje zdjęcia.",
        change: "Zmień w ustawieniach",
      },
    },
    guestbook: {
      description:
        "Wpisy od gości. Zatwierdzajcie je, wyróżniajcie najpiękniejsze i odpowiadajcie. Kapsuły czasu otworzą się w pierwszą rocznicę.",
      stats: {
        pending: "Do przeczytania",
        approved: "W księdze",
        hidden: "Ukryte",
        sealed: "Kapsuły czasu",
        hearts: "Polubienia",
      },
      flaggedNote: (n: number) =>
        `${n} ${plural(n, ["wpis zawiera", "wpisy zawierają", "wpisów zawiera"])} słowa, które mogą być niestosowne. Czekają na Waszą decyzję.`,
      filters: {
        label: "Filtr wpisów",
        pending: "Do przeczytania",
        approved: "W księdze",
        hidden: "Ukryte",
        sealed: "Kapsuły czasu",
        all: "Wszystkie",
      },
      search: "Szukaj w księdze",
      searchPlaceholder: "Autor, zaproszenie lub treść",
      searchSubmit: "Szukaj",
      clearSearch: "Wyczyść",
      empty: "Brak wpisów w tym widoku.",
      emptyAll:
        "Goście nie dodali jeszcze żadnych wpisów. Księga jest dostępna w menu strony gości.",
      settingsOff: {
        disabled: "Księga gości jest wyłączona: goście nie mogą się wpisywać.",
        private:
          "Wpisy nie są widoczne dla innych gości (każdy widzi tylko swoje).",
        noModeration:
          "Nowe wpisy pojawiają się od razu. Tylko te z niestosownymi słowami czekają na zatwierdzenie.",
        change: "Zmień w ustawieniach",
      },
      source: {
        invitation: "Zaproszenie",
        table: "Kod QR stołów",
        admin: "Dodany przez Was",
      },
      flagged: "Do sprawdzenia",
      pinned: "Wyróżniony",
      statusLabel: {
        pending: "Do przeczytania",
        approved: "W księdze",
        hidden: "Ukryty",
      },
      sealed: (date: string) => `Kapsuła czasu do ${date}`,
      sealedBody:
        "Treść jest zapieczętowana do pierwszej rocznicy. Możecie otworzyć ją wcześniej, ale niespodzianka przepadnie.",
      unseal: "Otwórz kapsułę teraz",
      unsealTitle: "Otworzyć kapsułę czasu?",
      unsealBody:
        "Wpis był przeznaczony na pierwszą rocznicę. Po otwarciu zobaczycie jego treść od razu.",
      unsealConfirm: "Otwórz",
      approve: "Zatwierdź",
      hide: "Ukryj",
      restore: "Przywróć",
      pin: "Wyróżnij",
      unpin: "Usuń wyróżnienie",
      reply: "Odpowiedz",
      editReply: "Edytuj odpowiedź",
      replyLabel: "Wasza odpowiedź",
      replyHint: "Goście zobaczą ją pod wpisem. Zostaw puste, aby usunąć.",
      replySave: "Zapisz odpowiedź",
      replied: "Odpowiedź zapisana.",
      delete: "Usuń",
      deleteTitle: (n: number) =>
        n === 1 ? "Usunąć wpis?" : `Usunąć wpisy (${n})?`,
      deleteBody: "Wpis zniknie na zawsze, razem z polubieniami.",
      cancel: "Anuluj",
      actions: "Akcje wpisu",
      select: (name: string) => `Zaznacz wpis: ${name}`,
      selectAll: "Zaznacz wszystkie na stronie",
      selected: (n: number) => `Zaznaczono: ${n}`,
      clearSelection: "Odznacz",
      done: (n: number) =>
        `Zmieniono ${n} ${plural(n, ["wpis", "wpisy", "wpisów"])}.`,
      failed: "Nie udało się. Spróbuj ponownie.",
      hearts: (n: number) =>
        `${n} ${plural(n, ["polubienie", "polubienia", "polubień"])}`,
      add: "Dodaj wpis",
      addTitle: "Dodaj wpis do księgi",
      addHint:
        "Np. przepisz kartkę z papierowej księgi albo życzenia przysłane SMS-em.",
      addAuthor: "Autor",
      addMessage: "Treść",
      addApproved: "Od razu w księdze",
      addSave: "Dodaj",
      added: "Wpis dodany.",
      export: "Eksport CSV",
      keepsake: "Pamiątka do druku",
      wall: "Pokaz na ekranie",
      page: (p: number, n: number) => `Strona ${p} z ${n}`,
      prev: "Poprzednia strona",
      next: "Następna strona",
      csv: {
        createdAt: "Data",
        author: "Autor",
        invitation: "Zaproszenie",
        source: "Źródło",
        status: "Status",
        prompt: "Temat",
        message: "Treść",
        reply: "Odpowiedź pary",
        pinned: "Wyróżniony",
        flagged: "Do sprawdzenia",
        capsule: "Kapsuła do",
        hearts: "Polubienia",
        sealedText: "[zapieczętowana kapsuła czasu]",
        yes: "tak",
        no: "nie",
      },
      keepsakePage: {
        title: "Księga gości",
        count: (n: number) =>
          `${n} ${plural(n, ["wpis", "wpisy", "wpisów"])} od naszych gości`,
        print: "Drukuj lub zapisz jako PDF",
        back: "Wróć do księgi",
        hint: "W oknie drukowania wybierz „Zapisz jako PDF”, aby zachować pamiątkę w pliku.",
        empty: "Brak zatwierdzonych wpisów do wydruku.",
      },
      wallPage: {
        exit: "Zamknij pokaz",
        fullscreen: "Pełny ekran",
        pause: "Wstrzymaj",
        play: "Wznów",
        empty: "Czekamy na pierwsze wpisy…",
        cta: "Wpiszcie się: menu na stronie z Waszego zaproszenia",
        ctaQr: "Zeskanujcie kod ze stołu albo ten obok i wpiszcie się",
        counter: (i: number, n: number) => `${i} / ${n}`,
      },
    },
    tables: {
      description:
        "Ułóż stoły jak na sali, połącz prostokątne w dłuższe i posadź gości na konkretnych miejscach.",
      addRound: "Stół okrągły",
      addRect: "Stół prostokątny",
      planLabel: "Plan sali",
      seatedStats: (seated: number, total: number) =>
        `Posadzeni: ${seated} z ${total}`,
      chairsStats: (used: number, all: number) =>
        `Zajęte miejsca: ${used} z ${all}`,
      unseated: "Bez miejsca",
      search: "Szukaj gościa",
      noUnseated: "Wszyscy goście mają miejsca.",
      noResults: "Brak gości pasujących do wyszukiwania.",
      attending: "Będzie",
      pending: "Czeka",
      declined: "Odmówił(a)",
      zoomIn: "Przybliż",
      zoomOut: "Oddal",
      fit: "Dopasuj widok",
      emptyPlan: "Sala jest pusta. Dodaj pierwszy stół przyciskiem powyżej.",
      hintIdle:
        "Przeciągnij gościa na krzesło albo kliknij gościa, a potem wolne krzesło. Przeciągnij stół, by go przesunąć; prostokątne łączą się po zbliżeniu.",
      hintPick: (name: string) =>
        `Kliknij wolne krzesło, aby posadzić: ${name}. Esc anuluje.`,
      table: "Stół",
      tableName: "Nazwa",
      tableNumber: "Numer",
      notes: "Notatki",
      tableSeats: (used: number, all: number) => `${used} z ${all} miejsc`,
      piece: "Zaznaczony element",
      pieceOf: (i: number, n: number) => `część ${i} z ${n}`,
      seatsRound: "Krzesła",
      seatsRect: "Krzesła na dłuższym boku",
      fewer: "Mniej krzeseł",
      more: "Więcej krzeseł",
      endSeats: "Krzesła u szczytów",
      rotate: "Obróć",
      deletePiece: "Usuń stół",
      deleteTitle: "Usunąć ten stół?",
      deleteBody: (n: number) =>
        n > 0
          ? `Siedzący przy nim goście (${n}) wrócą na listę bez miejsca.`
          : "Tej operacji nie można cofnąć.",
      cancel: "Anuluj",
      confirmDelete: "Usuń",
      seat: (n: number) => `Miejsce ${n}`,
      emptySeat: "Wolne miejsce",
      emptySeatHint: "Wybierz gościa z listy, a potem kliknij to krzesło.",
      unseat: "Usuń z miejsca",
      declinedWarning: "Ten gość odmówił udziału.",
      tableLabel: (number: number | null, name: string) =>
        number ? `Stół ${number}: ${name}` : name,
      chairLabel: (n: number, guest: string | null) =>
        guest ? `Miejsce ${n}: ${guest}` : `Miejsce ${n}: wolne`,
      unseatedToast: (names: string[]) =>
        `Bez miejsca (krzesło zniknęło): ${names.join(", ")}`,
      overlapError: "Stoły nie mogą na siebie nachodzić.",
      saveError: "Nie udało się zapisać zmiany. Spróbuj ponownie.",
    },
    events: {
      description:
        "Ceremonia, przyjęcie, poprawiny… Każde zaproszenie widzi tylko wydarzenia, na które jest zaproszone.",
      add: "Dodaj wydarzenie",
      newTitle: "Nowe wydarzenie",
      editTitle: "Edycja wydarzenia",
      backToList: "Wszystkie wydarzenia",
      emptyTitle: "Brak wydarzeń",
      emptyBody:
        "Dodaj ceremonię, przyjęcie i inne części uroczystości, a potem zaproś na nie gości.",
      until: (time: string) => `do ${time}`,
      invitedOf: (n: number, total: number) =>
        `${n} z ${total} ${plural(total, ["zaproszenia", "zaproszeń", "zaproszeń"])}`,
      guestsInvited: (n: number) =>
        `${n} ${plural(n, ["gość", "gości", "gości"])}`,
      showInvitations: "Zaproszenia",
      stats: {
        invited: "Zaproszeni goście",
        invitedHint: (inv: number, children: number) =>
          `${inv} ${plural(inv, ["zaproszenie", "zaproszenia", "zaproszeń"])}` +
          (children > 0
            ? `, w tym ${children} ${plural(children, ["dziecko", "dzieci", "dzieci"])}`
            : ""),
        attending: "Będzie",
        attendingHint: (children: number) =>
          children > 0
            ? `w tym ${children} ${plural(children, ["dziecko", "dzieci", "dzieci"])}`
            : "",
        declined: "Nie będzie",
        pending: "Bez odpowiedzi",
      },
      tabs: {
        label: "Sekcje wydarzenia",
        details: "Wydarzenie",
        guests: "Goście",
      },
      form: {
        details: "Wydarzenie",
        detailsHint: "Nazwa i czas, tak jak zobaczą je goście.",
        name: "Nazwa",
        nameHint: "Np. Ceremonia ślubna, Przyjęcie weselne, Poprawiny.",
        startsAt: "Początek",
        endsAt: "Koniec (opcjonalnie)",
        timeHint: "Czas polski.",
        place: "Miejsce",
        placeHint: "Goście dostaną z tego link do nawigacji.",
        venueName: "Nazwa miejsca",
        address: "Adres",
        mapUrl: "Link do mapy (opcjonalnie)",
        mapUrlHint:
          "Np. z Google Maps (Udostępnij → Kopiuj link). Bez linku nawigacja szuka po nazwie i adresie.",
        lat: "Szerokość geograficzna",
        lng: "Długość geograficzna",
        coordsHint: "Opcjonalnie, np. 52.2464 i 21.0145.",
        description: "Opis dla gości (opcjonalnie)",
        descriptionHint: "Np. dojazd, parking, dress code tej części.",
        inviteAll: "Zaproś wszystkie istniejące zaproszenia",
        inviteAllHint: (n: number) =>
          n === 0
            ? "Nie ma jeszcze żadnych zaproszeń."
            : `${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])}. Później możesz to zmienić w zakładce Goście.`,
        create: "Dodaj wydarzenie",
        saving: "Zapisywanie…",
        invalid: "Popraw zaznaczone pola.",
        notFound: "To wydarzenie zostało usunięte.",
      },
      guests: {
        title: "Kto jest zaproszony",
        hint: "Zaznacz zaproszenia, które obejmują to wydarzenie. Odznaczenie usuwa odpowiedzi gości na nie.",
        search: "Szukaj zaproszenia lub gościa",
        filterLabel: "Pokaż",
        filters: {
          all: "Wszystkie",
          invited: "Zaproszone",
          notInvited: "Niezaproszone",
        },
        inviteAll: "Zaproś wszystkie",
        removeAll: "Odznacz wszystkie",
        results: (n: number, total: number) =>
          n === total ? `${total} zaproszeń` : `${n} z ${total} zaproszeń`,
        noInvitations: "Nie ma jeszcze żadnych zaproszeń.",
        noResults: "Żadne zaproszenie nie pasuje do wyszukiwania.",
        toggle: (name: string) => `Zaproszone: ${name}`,
        status: {
          attending: "będzie",
          declined: "nie będzie",
          pending: "bez odpowiedzi",
        },
        child: "dziecko",
        plusOne: "osoba towarzysząca",
        notInvited: "Niezaproszone",
        saveFailed: "Nie udało się zapisać. Spróbuj ponownie.",
        removeTitle: "Usunąć odpowiedzi?",
        removeBody: (names: string) =>
          `Goście z: ${names} już odpowiedzieli na to wydarzenie. Odznaczenie usunie te odpowiedzi.`,
        removeConfirm: "Odznacz i usuń odpowiedzi",
      },
      delete: "Usuń wydarzenie",
      deleteTitle: "Usunąć wydarzenie?",
      deleteBody: (name: string, invitations: number, answers: number) =>
        `„${name}” zniknie z ${invitations} ${plural(invitations, ["zaproszenia", "zaproszeń", "zaproszeń"])}` +
        (answers > 0
          ? ` i usuniemy ${answers} ${plural(answers, ["odpowiedź", "odpowiedzi", "odpowiedzi"])} gości`
          : "") +
        ", razem z jego planem dnia. Tego nie można cofnąć.",
      deleteConfirm: "Usuń",
      actionFailed: "Nie udało się. Spróbuj ponownie.",
    },
    invitations: {
      add: "Dodaj zaproszenie",
      newTitle: "Nowe zaproszenie",
      editTitle: "Edycja zaproszenia",
      backToList: "Wszystkie zaproszenia",
      qrMenu: "Kod QR",
      hotel: {
        none: "Bez hotelu",
        needs: (n: number) =>
          `${n} ${plural(n, ["osoba", "osoby", "osób"])} potrzebuje`,
        needsUnknown: "Potrzebny",
        notNeeded: "Niepotrzebny",
        noAnswer: "Brak odpowiedzi",
      },
      stats: {
        invitations: "Zaproszenia",
        guests: "Goście",
        attending: "Będą",
        declined: "Nie będą",
        pending: "Bez odpowiedzi",
        hotel: "Potrzebują noclegu",
        hotelHint: (n: number) =>
          `${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])}`,
        responded: (n: number, total: number) =>
          `${n} z ${total} odpowiedziało`,
        opened: (n: number, total: number) => `${n} z ${total} otworzyło link`,
      },
      search: "Szukaj",
      searchPlaceholder: "Nazwisko, imię, kod, e-mail…",
      statusLabel: "Status",
      eventLabel: "Wydarzenie",
      allEvents: "Wszystkie wydarzenia",
      clearFilters: "Wyczyść filtry",
      filters: {
        all: "Wszystkie",
        awaiting: "Czekamy na odpowiedź",
        notOpened: "Nieotwarte",
        opened: "Otwarte, bez odpowiedzi",
        attending: "Potwierdzone",
        declined: "Odmowy",
      },
      status: {
        notOpened: "Nieotwarte",
        opened: "Otwarte",
        attending: "Potwierdzone",
        declined: "Odmowa",
      },
      guestStatus: {
        pending: "Brak odpowiedzi",
        attending: "Będzie",
        declined: "Nie będzie",
      },
      columns: {
        name: "Zaproszenie",
        hotel: "Nocleg",
        guests: "Goście",
        status: "Status",
        opened: "Ostatnio otwarte",
        created: "Dodane",
        actions: "Akcje",
      },
      sortBy: (label: string) => `Sortuj: ${label}`,
      sortLabel: "Sortowanie",
      sortAsc: "rosnąco",
      sortDesc: "malejąco",
      results: (n: number, total: number) =>
        n === total
          ? `${total} ${plural(total, ["zaproszenie", "zaproszenia", "zaproszeń"])}`
          : `${n} z ${total}`,
      attendingOf: (a: number, n: number) => `${a}/${n} będzie`,
      children: (n: number) => `dzieci: ${n}`,
      opens: (n: number) => `otwarte ${n}×`,
      never: "Jeszcze nie",
      emptyTitle: "Brak zaproszeń",
      emptyBody: "Dodaj pierwsze zaproszenie, aby wygenerować kod QR.",
      noResultsTitle: "Nic nie pasuje",
      noResultsBody: "Zmień wyszukiwanie lub wyczyść filtry.",
      rowActions: (name: string) => `Akcje: ${name}`,
      edit: "Edytuj",
      copyLink: "Kopiuj link",
      copied: "Skopiowano",
      copyFailed: "Nie udało się skopiować",
      showQr: "Pokaż kod QR",
      downloadSvg: "Pobierz SVG",
      downloadPng: "Pobierz PNG",
      pdf: {
        menu: "PDF do druku",
        menuLabel: "Zaproszenia do druku (PDF)",
        hint: (n: number) =>
          `${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])} z listy poniżej, jedno na stronę`,
        sizes: {
          a5: "A5 · 14,8 × 21 cm",
          a6: "A6 · 14,8 × 10,5 cm, do koperty 16 × 11 cm",
        },
        wood: "Z tłem z desek",
        paper: "Jasne tło (do drukarki domowej)",
        single: "Zaproszenie PDF",
        item: (size: "a5" | "a6", bg: "wood" | "paper") =>
          `${size.toUpperCase()}, ${bg === "wood" ? "tło z desek" : "jasne tło"}`,
      },
      qrTitle: "Kod QR zaproszenia",
      qrAlt: (name: string) => `Kod QR zaproszenia: ${name}`,
      regenerate: "Wygeneruj nowy kod",
      regenerateTitle: "Wygenerować nowy kod?",
      regenerateBody:
        "Stary kod i wydrukowany QR przestaną działać, a goście zostaną wylogowani. Trzeba będzie przekazać im nowy kod lub wydrukować nowe zaproszenie.",
      regenerateConfirm: "Tak, nowy kod",
      regenerated: (code: string) => `Nowy kod: ${code}`,
      delete: "Usuń zaproszenie",
      deleteTitle: "Usunąć zaproszenie?",
      deleteBody: (name: string) =>
        `„${name}” zostanie usunięte razem z gośćmi, ich odpowiedziami, preferencjami i miejscami przy stołach. Tej operacji nie można cofnąć.`,
      deleteConfirm: "Tak, usuń",
      reset: "Zresetuj zaproszenie",
      resetHint:
        "Usuwa odpowiedzi, preferencje, osobę towarzyszącą i licznik otwarć, jakby goście jeszcze nie otworzyli zaproszenia. Kod i dane zaproszenia zostają.",
      resetTitle: "Zresetować zaproszenie?",
      resetBody: (name: string) =>
        `Odpowiedzi „${name}” (obecność, diety, nocleg, dojazd, uwagi, osoba towarzysząca) i statystyki otwarć zostaną usunięte. Kod się nie zmienia, a goście mogą odpowiedzieć od nowa. Tej operacji nie można cofnąć.`,
      resetConfirm: "Tak, zresetuj",
      actionFailed: "Nie udało się. Odśwież stronę i spróbuj ponownie.",
      form: {
        details: "Dane zaproszenia",
        detailsHint: "Tak jak na wydruku i na stronie gościa.",
        displayName: "Nazwa zaproszenia",
        displayNameHint: "Np. Anna i Piotr Kowalscy",
        salutation: "Powitanie",
        salutationHint: "Np. Drodzy Anno i Piotrze",
        maxGuests: "Limit osób",
        maxGuestsHint: "Ile osób może potwierdzić to zaproszenie.",
        allowPlusOne: "Osoba towarzysząca",
        allowPlusOneHint: "Gość może sam dopisać osobę towarzyszącą.",
        events: "Wydarzenia",
        eventsHint: "Na które wydarzenia jest to zaproszenie.",
        noEvents: "Nie ma jeszcze żadnych wydarzeń.",
        notes: "Notatki pary młodej",
        notesHint: "Widoczne tylko w panelu.",
        prefs: "Preferencje gości",
        prefsHint:
          "Każda preferencja ma tu wszystkie swoje ustawienia. Wyłączona jest dla gości całkowicie niewidoczna.",
        prefDiet: "Dieta",
        prefDietHint: "Wybór diety dla każdej osoby.",
        prefAccommodation: "Nocleg (odpowiedź gości)",
        prefAccommodationHint:
          "Pytanie, czy goście potrzebują noclegu, i na które noce.",
        prefNotes: "Uwagi do zaproszenia",
        prefNotesHint: "Pole na wiadomość od gości do pary młodej.",
        hotel: "Hotel na zaproszeniu",
        hotelHint:
          "Wybrany hotel (nazwa i adres) pojawi się na wydrukowanym zaproszeniu i na stronie zaproszenia.",
        hotelNone: "Bez noclegu",
        noHotels: "Najpierw dodaj noclegi w sekcji Noclegi.",
        defaultHotel: "Wstępnie zaznacz: potrzebny nocleg",
        defaultHotelHint:
          "Goście zobaczą to już zaznaczone przy pierwszym otwarciu zaproszenia i mogą to zmienić.",
        defaultNights: "Wstępnie zaznaczone noce",
        defaultNightsNoEvents: "Najpierw wybierz wydarzenia.",
        /** One night, named by the evening it starts → the morning it ends. */
        defaultNight: (from: string, to: string) => `${from} → ${to}`,
        defaultAnswered:
          "Goście już zapisali swoją odpowiedź, więc ta zmiana jej nie nadpisze.",
        guests: "Goście",
        guestsHint: "Osoby imiennie zaproszone, w kolejności z zaproszenia.",
        guest: (n: number) => `Gość ${n}`,
        firstName: "Imię",
        lastName: "Nazwisko",
        isChild: "Dziecko",
        childAge: "Wiek",
        email: "E-mail",
        phone: "Telefon",
        plusOne: "Osoba towarzysząca",
        optInEmail: "zgoda na e-maile",
        optInSms: "zgoda na SMS",
        addGuest: "Dodaj gościa",
        removeGuest: (name: string) => `Usuń gościa ${name}`,
        moveUp: "Przenieś wyżej",
        moveDown: "Przenieś niżej",
        save: "Zapisz zmiany",
        create: "Utwórz zaproszenie",
        saving: "Zapisywanie…",
        saved: "Zapisano",
        invalid: "Popraw zaznaczone pola.",
        notFound: "To zaproszenie już nie istnieje.",
      },
      tabs: {
        label: "Sekcje zaproszenia",
        settings: "Zaproszenie",
        answers: "Odpowiedzi",
      },
      access: {
        title: "Dostęp gości",
        hint: "Goście otwierają zaproszenie kodem QR z wydruku albo linkiem.",
        code: "Kod zaproszenia",
        link: "Link do zaproszenia",
      },
      answers: {
        guests: "Odpowiedzi gości",
        submittedAt: (when: string) => `Wysłane ${when}`,
        notSubmitted: "Jeszcze bez odpowiedzi",
        notOpened:
          "Goście jeszcze nie otworzyli zaproszenia. Poniżej zobaczysz ich odpowiedzi, gdy je wyślą.",
        openedNoAnswer:
          "Goście otworzyli zaproszenie, ale jeszcze nie wysłali odpowiedzi.",
        ofGuests: (n: number) =>
          `z ${n} ${plural(n, ["gościa", "gości", "gości"])}`,
        opened: "Otwarcia",
        lastOpened: (when: string) => `ostatnio ${when}`,
        neverOpened: "jeszcze nie otwarte",
        childAge: (n: number) =>
          `Dziecko, ${n} ${plural(n, ["rok", "lata", "lat"])}`,
        diet: "Dieta",
        allergies: "Alergie i nietolerancje",
        highChair: "Krzesełko do karmienia",
        guestNotes: "Uwagi",
        none: "–",
        yes: "Tak",
        no: "Nie",
        logistics: "Nocleg i dojazd",
        noLogistics:
          "Goście jeszcze nie odpowiedzieli na pytania o nocleg i dojazd.",
        accommodation: "Nocleg",
        noAccommodation: "Niepotrzebny",
        transport: "Dojazd",
        seats: (n: number) =>
          `${n} ${plural(n, ["wolne miejsce", "wolne miejsca", "wolnych miejsc"])}`,
        householdNotes: "Uwagi dla pary młodej",
      },
    },
    plan: {
      description:
        "Przebieg dnia minuta po minucie. Goście widzą tylko punkty oznaczone jako widoczne, a ekipa – cały dzień z notatkami do swoich punktów.",
      tabsLabel: "Wydarzenia i ekipa",
      crewTab: "Ekipa",
      noEventsTitle: "Najpierw dodaj wydarzenie",
      noEventsBody:
        "Plan dnia układa się w ramach wydarzeń: ceremonii, przyjęcia, poprawin.",
      noEventsAction: "Dodaj wydarzenie",
      emptyTitle: "Brak punktów",
      emptyBody: "Dodaj pierwszy punkt planu, np. powitanie gości.",
      add: "Dodaj punkt",
      steps: (n: number) => `${n} ${plural(n, ["punkt", "punkty", "punktów"])}`,
      visible: "Widoczne dla gości",
      hidden: "Tylko dla was i ekipy",
      hasNote: "Ma prywatną notatkę",
      actions: "Akcje punktu",
      edit: "Edytuj",
      shift: "Przesuń ten i kolejne…",
      delete: "Usuń",
      deleteTitle: "Usunąć punkt?",
      deleteBody: (title: string) =>
        `Punkt „${title}” zniknie z planu gości i ekipy. Tego nie można cofnąć.`,
      deleteConfirm: "Usuń punkt",
      actionFailed: "Nie udało się. Spróbuj ponownie.",
      form: {
        addTitle: "Nowy punkt",
        editTitle: "Edycja punktu",
        startsAt: "Początek",
        startsAtHint: "Po północy wybierz następny dzień.",
        title: "Nazwa",
        titleHint: "Np. Pierwszy taniec",
        location: "Miejsce",
        locationHint: "Krótko, np. Sala B, przed kościołem",
        description: "Opis dla gości i ekipy",
        privateNote: "Prywatna notatka",
        privateNoteHint:
          "Widzicie ją wy i przypisane osoby z ekipy. Goście nigdy.",
        visible: "Widoczne dla gości",
        visibleHint: "Wyłącz dla punktów organizacyjnych, np. rozliczeń.",
        crew: "Kto odpowiada",
        crewHint: "Te osoby zobaczą punkt wyróżniony i z notatką.",
        noCrew: "Dodaj osoby w zakładce Ekipa.",
        save: "Zapisz",
        saving: "Zapisywanie…",
        invalid: "Popraw zaznaczone pola.",
        notFound: "Ten punkt lub wydarzenie już nie istnieje.",
      },
      shiftDialog: {
        title: "Przesuń punkty",
        body: (title: string, n: number) =>
          `„${title}” i ${n === 0 ? "żaden kolejny punkt" : `${n} ${plural(n, ["kolejny punkt", "kolejne punkty", "kolejnych punktów"])}`} tego wydarzenia.`,
        minutes: "O ile minut",
        minutesHint: "Ujemna liczba przesuwa wcześniej, np. -15.",
        later: (n: number) => `+${n} min`,
        confirm: "Przesuń",
        moved: (n: number) =>
          `Przesunięto ${n} ${plural(n, ["punkt", "punkty", "punktów"])}.`,
      },
    },
    crew: {
      description:
        "Każda osoba dostaje własny link do planu dnia. Link działa bez logowania – wysyłajcie go tylko tej osobie.",
      emptyTitle: "Brak osób w ekipie",
      emptyBody: "Dodaj DJ-a, fotografa, wodzireja, świadków…",
      add: "Dodaj osobę",
      steps: (n: number) =>
        n === 0
          ? "brak punktów"
          : `${n} ${plural(n, ["punkt", "punkty", "punktów"])}`,
      contactBadge: "Kontakt dla ekipy",
      copyLink: "Kopiuj link",
      newLink: "Nowy link",
      newLinkTitle: "Wygenerować nowy link?",
      newLinkBody: (name: string) =>
        `Dotychczasowy link ${name} przestanie działać od razu. Trzeba będzie wysłać nowy.`,
      newLinkConfirm: "Wygeneruj nowy link",
      newLinkDone: "Nowy link gotowy – skopiuj go i wyślij.",
      edit: "Edytuj",
      actions: "Akcje osoby",
      delete: "Usuń",
      deleteTitle: "Usunąć osobę z ekipy?",
      deleteBody: (name: string) =>
        `${name} zniknie z przypisanych punktów, a link przestanie działać.`,
      deleteConfirm: "Usuń osobę",
      form: {
        addTitle: "Nowa osoba w ekipie",
        editTitle: "Edycja osoby",
        name: "Imię",
        role: "Rola",
        roleHint: "Np. DJ, Fotograf, Wodzirej, Świadek",
        phone: "Telefon",
        email: "E-mail",
        adminNote: "Notatka dla was",
        adminNoteHint:
          "Np. zaliczka, godziny pracy. Nie widzi jej nikt z ekipy.",
        showAsContact: "Kontakt dla całej ekipy",
        showAsContactHint:
          "Numer pojawi się na planie każdej osoby, np. dla wodzireja.",
        save: "Zapisz",
        saving: "Zapisywanie…",
        invalid: "Popraw zaznaczone pola.",
        notFound: "Ta osoba już nie istnieje.",
      },
    },
    accommodation: {
      description:
        "Miejsca noclegowe dla gości i kto gdzie śpi. Przypisany nocleg drukuje się na zaproszeniu i widzą go goście.",
      tabsLabel: "Przydział i obiekty",
      assignTab: "Przydział",
      placesTab: "Obiekty",
      stats: {
        households: "Gospodarstwa z noclegiem",
        people: "Osoby",
        unassigned: "Bez przydziału",
        preset: "Wg waszego ustawienia",
        presetHint: "Goście jeszcze nie odpowiedzieli",
      },
      nights: {
        title: "Noce",
        description:
          "Ile osób potrzebuje łóżka każdej nocy i jak to się ma do zarezerwowanych miejsc.",
        night: "Noc",
        nightLabel: (from: string, to: string) => `${from} → ${to}`,
        total: "Razem",
        unassigned: "Bez przydziału",
        empty:
          "Dodaj wydarzenia, aby zobaczyć noce, na które goście mogą potrzebować noclegu.",
        over: (n: number) => `Brakuje ${n}`,
        capacity: (n: number) => `z ${n}`,
      },
      households: {
        title: "Gospodarstwa",
        description:
          "Wybierz obiekt dla każdego gospodarstwa. Zmiana zapisuje się od razu.",
        filtersLabel: "Pokaż",
        filters: {
          needs: "Potrzebują noclegu",
          unassigned: "Bez przydziału",
          issues: "Do sprawdzenia",
          all: "Wszystkie",
        },
        empty: "Brak gospodarstw w tym widoku.",
        people: (n: number) => `${n} ${plural(n, ["osoba", "osoby", "osób"])}`,
        noNightsPicked: "Nie wybrano nocy",
        preset: "Wasze ustawienie",
        presetHint: "Goście jeszcze nie zapisali odpowiedzi",
        place: "Obiekt",
        placeFor: (name: string) => `Obiekt dla: ${name}`,
        none: "Bez noclegu",
        noPlaces: "Najpierw dodaj obiekt w zakładce Obiekty.",
        saved: "Zapisano przydział.",
        failed: "Nie udało się zapisać przydziału.",
        issues: {
          unassigned: "Bez przydziału",
          notNeeded: "Nie potrzebują noclegu",
          declined: "Nie przyjdą",
          noNights: "Bez wybranych nocy",
        },
      },
      places: {
        title: "Obiekty",
        description:
          "Hotele i pensjonaty dla gości. Kolejność jest taka, jak zobaczą ją goście.",
        add: "Dodaj obiekt",
        emptyTitle: "Brak obiektów",
        emptyBody: "Dodaj hotel lub pensjonat, w którym nocują goście.",
        distance: (km: string) => `${km} km`,
        capacity: (n: number) =>
          `${n} ${plural(n, ["miejsce", "miejsca", "miejsc"])}`,
        assigned: (n: number) =>
          n === 0
            ? "brak przypisanych"
            : `${n} ${plural(n, ["gospodarstwo", "gospodarstwa", "gospodarstw"])}`,
        code: (code: string) => `Kod: ${code}`,
        website: "Strona",
        actions: "Akcje obiektu",
        edit: "Edytuj",
        moveUp: "Przesuń wyżej",
        moveDown: "Przesuń niżej",
        delete: "Usuń",
        deleteTitle: "Usunąć obiekt?",
        deleteBody: (name: string, households: number) =>
          households === 0
            ? `Obiekt „${name}” zniknie z listy. Tego nie można cofnąć.`
            : `Obiekt „${name}” zniknie z listy, a ${households} ${plural(households, ["gospodarstwo straci", "gospodarstwa stracą", "gospodarstw straci"])} przydział. Tego nie można cofnąć.`,
        deleteConfirm: "Usuń obiekt",
      },
      form: {
        addTitle: "Nowy obiekt",
        editTitle: "Edycja obiektu",
        name: "Nazwa",
        nameHint: "Np. Hotel Pod Lipami",
        address: "Adres",
        distanceKm: "Odległość od sali (km)",
        url: "Strona lub rezerwacja",
        phone: "Telefon",
        discountCode: "Kod rabatowy",
        discountCodeHint: "Goście podają go przy rezerwacji.",
        capacity: "Zarezerwowane miejsca",
        capacityHint: "Liczba łóżek. Puste, jeśli nie liczycie.",
        notes: "Informacje dla gości",
        notesHint: "Np. zameldowanie od 14:00, śniadanie w cenie.",
        save: "Zapisz",
        saving: "Zapisywanie…",
        invalid: "Popraw zaznaczone pola.",
        notFound: "Ten obiekt już nie istnieje.",
      },
    },
  },

  planPage: {
    empty: "Plan dnia pojawi się tutaj wkrótce.",
    noSession:
      "Otwórz plan z linku na zaproszeniu, aby zobaczyć przebieg dnia.",
  },

  venuesPage: {
    lead: "Gdzie się widzimy i jak tam dojechać.",
    empty: "Miejsca pojawią się tutaj wkrótce.",
    googleMaps: "Google Maps",
    appleMaps: "Mapy Apple",
    navigate: "Prowadź do celu",
    mapsFor: (venue: string) => ` (${venue})`,
    questions: "Pytania o dojazd?",
    questionsLead: "Zadzwońcie, chętnie pomożemy.",
    call: (name: string, phone: string) => `${name}: ${phone}`,
  },

  accommodationPage: {
    lead: "Miejsca, w których mogą nocować goście.",
    empty: "Informacje o noclegach pojawią się tutaj wkrótce.",
    yours: "Wasz nocleg",
    yourNights: (nights: string) => `Zgłoszone noce: ${nights}`,
    others: "Inne noclegi w okolicy",
    distance: (km: string) => `${km} km od sali`,
    showOnMap: "Pokaż na mapie",
    website: "Strona i rezerwacja",
    call: (phone: string) => `Zadzwoń: ${phone}`,
    discountCode: "Kod rabatowy",
    discountCodeHint: "Podajcie go przy rezerwacji.",
  },

  seatPage: {
    hidden: "Plan stołów pojawi się tutaj bliżej dnia ślubu.",
    tableOnly:
      "Swoje miejsce zobaczysz, gdy otworzysz zaproszenie z kodu QR na zaproszeniu.",
    empty: "Plan stołów jest jeszcze w przygotowaniu.",
    table: (number: number | null, name: string) =>
      number ? `Stół ${number}` + (name ? ` · ${name}` : "") : name,
    seat: (n: number) => `miejsce ${n}`,
    noSeat: "jeszcze bez miejsca",
    noSeats: "Wasze miejsca jeszcze się układają. Zajrzyjcie tu później.",
    tableMates: "Przy stole także",
    planTitle: "Plan sali",
    planLabel: "Plan sali ze stołami. Wasze miejsca są wyróżnione.",
    planLabelAll: "Plan sali ze stołami.",
    legendYours: "Wasze miejsca",
  },

  crewPage: {
    title: "Plan dnia",
    metaTitle: "Plan dnia – ekipa",
    hello: (name: string, role: string) => `${name} · ${role}`,
    intro:
      "Wasze punkty są wyróżnione. Godziny mogą się przesunąć – w razie wątpliwości dzwoń.",
    yours: "Twój punkt",
    with: "Razem z",
    note: "Notatka",
    contacts: "Kontakt",
    call: (name: string) => `Zadzwoń: ${name}`,
    empty: "Nie masz jeszcze przypisanych punktów.",
    invalidTitle: "Link nieaktualny",
    invalidBody:
      "Ten link do planu dnia już nie działa. Poproś parę młodą o nowy.",
    limitedTitle: "Spróbuj za chwilę",
    limitedBody: "Zbyt wiele prób otwarcia linku. Spróbuj ponownie później.",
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
