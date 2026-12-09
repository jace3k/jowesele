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
    adminMode: "Tryb administratora",
    adminPanelLink: "Wróć do panelu",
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
    contacts: {
      open: "Powiadomienia e-mailem lub SMS-em",
      hintOff: (many: boolean) =>
        many
          ? "Chcecie dostać potwierdzenie odpowiedzi i przypomnienie przed terminem? Zostawcie kontakt."
          : "Chcesz dostać potwierdzenie odpowiedzi i przypomnienie przed terminem? Zostaw kontakt.",
      hintOn: (who: string) => `Powiadomienia włączone: ${who}.`,
      channelEmail: "e-mail",
      channelSms: "SMS",
      title: "Powiadomienia",
      lead: "Wyślemy potwierdzenie odpowiedzi, przypomnienie przed terminem i ważne informacje organizacyjne. Danych nie przekażemy nikomu poza dostawcą wysyłki.",
      privacy: "Jak przetwarzamy dane",
      email: "Adres e-mail",
      phone: "Telefon komórkowy",
      emailRequired: "Podaj adres e-mail, aby otrzymywać e-maile.",
      save: "Zapisz",
      saving: "Zapisywanie…",
      saved: "Zapisane. Dziękujemy!",
      close: "Zamknij",
    },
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
    dropTitle: "Przeciągnij zdjęcia tutaj",
    dropOr: "albo",
    dropRelease: "Upuść, aby wysłać",
    maxSize: (mb: number) => `Maks. ${mb} MB na zdjęcie.`,
    uploading: "Wysyłanie…",
    uploadingCount: (done: number, total: number) =>
      `Wysłano ${done} z ${total}`,
    captionLabel: "Podpis pod zdjęciami (opcjonalnie)",
    captionPlaceholder: "np. Ania i Tomek",
    tooLarge: (mb: number) => `Plik jest za duży (maks. ${mb} MB).`,
    invalidType: "To nie jest zdjęcie (JPG, PNG, WEBP lub HEIC).",
    rateLimited: "Za dużo zdjęć naraz. Odczekaj chwilę i spróbuj ponownie.",
    storageFull:
      "Serwer chwilowo nie przyjmuje zdjęć. Daj znać parze młodej, prosimy.",
    uploadDisabled: "Wgrywanie zdjęć jest teraz wyłączone.",
    uploadFailed: "Nie udało się wysłać. Spróbuj ponownie.",
    sessionExpired: "Sesja wygasła. Zeskanuj kod QR jeszcze raz.",
    statusQueued: "Czeka",
    statusWaiting: "Czeka na swoją kolej…",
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

  music: {
    title: "Muzyka",
    lead: "Pomóżcie nam ułożyć playlistę! Zaproponujcie piosenkę, przy której ruszycie na parkiet, i głosujcie na propozycje innych gości.",
    disabled: "Propozycje muzyczne są teraz zamknięte. Zajrzyj tu później!",
    deadlinePassed: (date: string) =>
      `Propozycje przyjmowaliśmy do ${date}. Dziękujemy za wszystkie!`,
    deadlineInfo: (date: string) => `Propozycje przyjmujemy do ${date}.`,
    limitInfo: (left: number) =>
      `Możesz dodać jeszcze ${left} ${plural(left, ["propozycję", "propozycje", "propozycji"])}.`,
    limitReached: (n: number) =>
      `Dodano już ${n} ${plural(n, ["propozycję", "propozycje", "propozycji"])}, tyle ile można. Możesz za to głosować na propozycje innych.`,
    momentsTitle: "Ważne momenty",
    momentsLead: "Te utwory wybraliśmy sami.",
    surprise: "Niespodzianka, usłyszycie na weselu!",
    listen: (title: string) => `Posłuchaj: ${title}`,
    listenShort: "Posłuchaj",
    formTitle: "Zaproponuj utwór",
    kindLabel: "Twoje życzenie",
    kinds: {
      request: {
        label: "Zagrajcie, proszę",
        hint: "Piosenka, przy której ruszysz na parkiet.",
      },
      do_not_play: {
        label: "Proszę, nie grajcie",
        hint: "Utwór, którego wolisz nie usłyszeć. Zobaczy go tylko para młoda i DJ.",
      },
    },
    titleLabel: "Tytuł utworu",
    titlePlaceholder: "np. Dancing Queen",
    artistLabel: "Wykonawca (opcjonalnie)",
    artistPlaceholder: "np. ABBA",
    linkLabel: "Link do utworu (opcjonalnie)",
    linkHint:
      "Ze Spotify, YouTube, Tidala lub Apple Music. DJ łatwiej znajdzie właściwą wersję.",
    linkPlaceholder: "https://open.spotify.com/track/…",
    dedicationLabel: "Dedykacja (opcjonalnie)",
    dedicationHint:
      "Dla kogo ta piosenka? Np. „Dla Babci Zosi, która tańczy najlepiej”.",
    nameLabel: "Twoje imię (opcjonalnie)",
    namePlaceholder: "np. Kasia ze stołu 4",
    charsLeft: (n: number) =>
      `Zostało ${n} ${plural(n, ["znak", "znaki", "znaków"])}`,
    submit: "Wyślij propozycję",
    submitting: "Wysyłanie…",
    thanksPublished: "Dziękujemy! Propozycja jest już na liście.",
    thanksPending:
      "Dziękujemy! Propozycja pojawi się na liście, gdy para młoda ją zobaczy.",
    thanksAvoid: "Dziękujemy! Przekażemy DJ-owi, żeby tego nie grał.",
    thanksVoted:
      "Ktoś już zaproponował ten utwór, więc dodaliśmy do niego Twój głos.",
    another: "Zaproponuj kolejny utwór",
    rateLimited:
      "Za dużo propozycji naraz. Odczekaj chwilę i spróbuj ponownie.",
    sessionExpired: "Sesja wygasła. Zeskanuj kod QR jeszcze raz.",
    saveFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    fixFields: "Popraw zaznaczone pola.",
    ownTitle: "Twoje propozycje",
    status: {
      pending: "Czeka na akceptację",
      approved: "Na liście",
      hidden: "Ukryta przez parę młodą",
    },
    djStatus: {
      new: "",
      planned: "W planie DJ-a",
      played: "Zagrane!",
      rejected: "Nie zmieściło się w planie",
    },
    kindBadge: {
      request: "Zagrajcie",
      must_play: "Musi zagrać",
      do_not_play: "Nie grajcie",
    },
    delete: "Usuń",
    deleteLabel: (title: string) => `Usuń propozycję: ${title}`,
    deleteConfirm: "Na pewno usunąć tę propozycję?",
    deleted: "Propozycja usunięta.",
    listTitle: "Propozycje gości",
    listCount: (n: number) =>
      `${n} ${plural(n, ["utwór", "utwory", "utworów"])}`,
    listPrivate:
      "Propozycje innych gości zobaczysz później. Tymczasem widzisz tylko swoje.",
    empty: "Lista czeka na pierwszą propozycję. Może Twoja?",
    sortLabel: "Kolejność",
    sort: { popular: "Najpopularniejsze", newest: "Najnowsze" },
    vote: (title: string) => `Zagłosuj na: ${title}`,
    unvote: (title: string) => `Cofnij głos na: ${title}`,
    votes: (n: number) => `${n} ${plural(n, ["głos", "głosy", "głosów"])}`,
    yours: "Twoja propozycja",
    by: (name: string) => `od: ${name}`,
    dedication: "Dedykacja",
    loadMore: "Pokaż więcej utworów",
  },

  pwa: {
    installHint:
      "Dodaj do ekranu głównego, aby mieć plan wesela zawsze pod ręką.",
    installLabel: "Wskazówka: dodaj do ekranu głównego",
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
      rsvpReminderDays: "Przypomnienia o odpowiedzi",
      rsvpReminderDaysHint:
        "Ile dni przed terminem przypomnieć zaproszeniom bez odpowiedzi, np. „7, 2”. Tylko goście, którzy zgodzili się na e-maile lub SMS-y. Zostaw puste, aby nie wysyłać.",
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
      notifications:
        "Powiadomienia e-mail i SMS (zapisy na zaproszeniu i wysyłka)",
      photoUpload: "Wgrywanie zdjęć",
      guestbook: "Księga gości",
      guestbookModeration: "Wpisy w księdze czekają na zatwierdzenie",
      guestbookPublic: "Wpisy w księdze widoczne dla wszystkich gości",
      guestbookTableWriting: "Wpisy do księgi z kodu QR stołów",
      galleryPublic: "Galeria widoczna dla gości",
      seating: "Plan stołów widoczny dla gości",
      music: "Propozycje muzyczne",
      musicModeration: "Propozycje czekają na zatwierdzenie",
      musicPublic: "Propozycje widoczne dla gości (z głosowaniem)",
      musicSection: "Muzyka",
      musicSectionHint:
        "Ile propozycji może dodać jedno zaproszenie i do kiedy. Goście z kodu QR stołów mają tylko limit tempa.",
      musicLimit: "Limit propozycji na zaproszenie",
      musicDeadline: "Termin propozycji",
      musicDeadlineHint:
        "Czas warszawski. Zostaw puste, aby przyjmować propozycje bez terminu.",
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
    notifications: {
      description:
        "E-maile i SMS-y do gości: wysyłka ręczna, automatyczne wiadomości i historia.",
      disabled:
        "Powiadomienia są wyłączone w ustawieniach: goście nie widzą ich na zaproszeniu i nic nie jest wysyłane.",
      testMode: (channels: string) =>
        `Tryb testowy (${channels}): wiadomości trafiają tylko do logów workera, nic nie jest wysyłane.`,
      stats: {
        emailConsent: "Zgoda na e-maile",
        smsConsent: "Zgoda na SMS-y",
        unanswered: "Bez odpowiedzi, z kontaktem",
        sent: "Wysłane",
        failed: "Błędy",
      },
      auto: {
        title: "Automatyczne wiadomości",
        hint: "Wysyła je worker, tylko do gości, którzy wyrazili zgodę.",
        confirmation:
          "Potwierdzenie odpowiedzi: 10 minut po zapisaniu odpowiedzi na zaproszeniu.",
        reminders: (days: string, deadline: string) =>
          `Przypomnienia o odpowiedzi: ${days} dni przed terminem (${deadline}), o 10:00.`,
        remindersOff: "Przypomnienia o odpowiedzi są wyłączone.",
        noDeadline:
          "Brak terminu odpowiedzi, więc przypomnienia nie są wysyłane.",
        siteNotReady:
          "Strona dla gości nie jest gotowa, więc przypomnienia czekają.",
        change: "Zmień w ustawieniach",
      },
      compose: {
        title: "Wyślij wiadomość",
        hint: "Trafi do gości, którzy zgodzili się na wybrany kanał. Podgląd pokazuje treść dla pierwszego odbiorcy.",
        template: "Wiadomość",
        templates: {
          "rsvp-reminder": "Przypomnienie o odpowiedzi",
          "thank-you": "Podziękowanie po weselu",
        },
        audience: "Do kogo",
        audiences: {
          unanswered: "Zaproszenia bez odpowiedzi",
          attending: "Goście obecni na wydarzeniu",
          all: "Wszyscy goście",
        },
        reminderOnlyUnanswered:
          "Przypomnienie trafia tylko do zaproszeń bez odpowiedzi.",
        channels: "Kanały",
        channelLabels: { email: "E-mail", sms: "SMS" },
        recipients: (email: number, sms: number, households: number) =>
          `Odbiorcy: e-mail ${email}, SMS ${sms} · ${households} ${plural(households, ["zaproszenie", "zaproszenia", "zaproszeń"])}`,
        noRecipients:
          "Nikt z tej grupy nie zgodził się na wybrane kanały, więc nie ma do kogo wysłać.",
        counting: "Liczenie odbiorców…",
        previewFor: (name: string) => `Podgląd dla: ${name}`,
        emailPreview: "Podgląd e-maila",
        subject: (s: string) => `Temat: ${s}`,
        smsPreview: "Podgląd SMS-a",
        smsStats: (length: number, segments: number, ucs2: boolean) =>
          `${length} ${plural(length, ["znak", "znaki", "znaków"])} · ${segments} ${plural(segments, ["część", "części", "części"])}${ucs2 ? " · znaki spoza GSM skracają część do 70" : ""}`,
        send: "Wyślij",
        sending: "Wysyłanie…",
        confirmTitle: "Wysłać wiadomość?",
        confirmBody: (n: number, template: string) =>
          `${n} ${plural(n, ["wiadomość", "wiadomości", "wiadomości"])} („${template}”) trafi do kolejki. Tego nie da się cofnąć.`,
        confirm: "Wyślij",
        cancel: "Anuluj",
        queued: (n: number) =>
          `Dodano do kolejki: ${n} ${plural(n, ["wiadomość", "wiadomości", "wiadomości"])}.`,
      },
      log: {
        title: "Historia wysyłki",
        filtersLabel: "Filtr statusu",
        filters: {
          all: "Wszystkie",
          sent: "Wysłane",
          failed: "Błędy",
          skipped: "Pominięte",
        },
        columns: {
          when: "Kiedy",
          guest: "Gość",
          template: "Wiadomość",
          channel: "Kanał",
          status: "Status",
          recipient: "Odbiorca",
        },
        templates: {
          "rsvp-confirmation": "Potwierdzenie odpowiedzi",
          "rsvp-reminder": "Przypomnienie o odpowiedzi",
          "thank-you": "Podziękowanie",
        } as Record<string, string>,
        status: {
          queued: "W kolejce",
          sent: "Wysłane",
          failed: "Błąd",
          skipped: "Pominięte",
        },
        reasons: {
          "no consent or no address": "brak zgody lub adresu",
          "already answered": "już odpowiedzieli",
        } as Record<string, string>,
        deletedGuest: "Gość usunięty",
        empty: "Nic jeszcze nie wysłano.",
        emptyFiltered: "Brak wpisów dla tego filtra.",
        newer: "Nowsze",
        older: "Starsze",
        page: (p: number, n: number) => `Strona ${p} z ${n}`,
      },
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
        free: "Wolne miejsce na dysku",
      },
      filters: {
        label: "Filtr zdjęć",
        visible: "Widoczne",
        hidden: "Ukryte",
        issues: "Przetwarzane i błędy",
        all: "Wszystkie",
      },
      upload: "Dodaj zdjęcia",
      uploadDropHint: "Możesz też przeciągnąć zdjęcia na tę stronę.",
      dropOverlay: "Upuść zdjęcia, aby je dodać",
      dropOverlayHint: "JPG, PNG, WEBP lub HEIC",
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
    music: {
      description:
        "Propozycje gości, Wasze kluczowe momenty i lista dla DJ-a. Zatwierdzajcie, scalajcie duplikaty i oznaczajcie, co zagrać.",
      tabs: {
        label: "Sekcje muzyki",
        requests: "Propozycje",
        moments: "Kluczowe momenty",
        dj: "Dla DJ-a",
      },
      stats: {
        pending: "Do akceptacji",
        approved: "Na liście",
        planned: "W planie",
        played: "Zagrane",
        doNotPlay: "Nie grać",
        votes: "Głosy",
      },
      flaggedNote: (n: number) =>
        `${n} ${plural(n, ["propozycja zawiera", "propozycje zawierają", "propozycji zawiera"])} słowa, które mogą być niestosowne. Czekają na Waszą decyzję.`,
      filters: {
        label: "Filtr propozycji",
        pending: "Do akceptacji",
        approved: "Na liście",
        hidden: "Ukryte",
        duplicates: "Duplikaty",
        all: "Wszystkie",
      },
      kindFilter: "Rodzaj",
      djFilter: "Status DJ-a",
      sortLabel: "Sortuj",
      any: "Wszystkie",
      sort: {
        votes: "Najwięcej głosów",
        newest: "Najnowsze",
        title: "Tytuł A–Z",
      },
      search: "Szukaj propozycji",
      searchPlaceholder: "Tytuł, wykonawca, gość lub dedykacja",
      searchSubmit: "Szukaj",
      clearSearch: "Wyczyść",
      empty: "Brak propozycji w tym widoku.",
      emptyAll:
        "Goście nie zaproponowali jeszcze żadnych utworów. Strona „Muzyka” jest w menu strony gości.",
      settingsOff: {
        disabled:
          "Propozycje muzyczne są wyłączone: goście ich nie widzą i nie mogą dodawać.",
        private:
          "Propozycje nie są widoczne dla innych gości (każdy widzi tylko swoje, bez głosowania).",
        moderation: "Nowe propozycje czekają na Waszą akceptację.",
        deadline: (date: string) =>
          `Termin propozycji minął (${date}). Goście mogą już tylko głosować.`,
        change: "Zmień w ustawieniach",
      },
      kind: {
        request: "Propozycja",
        must_play: "Musi zagrać",
        do_not_play: "Nie grać",
      },
      source: {
        invitation: "Zaproszenie",
        table: "Kod QR stołów",
        admin: "Dodane przez Was",
      },
      statusLabel: {
        pending: "Do akceptacji",
        approved: "Na liście",
        hidden: "Ukryta",
      },
      djStatusLabel: {
        new: "Nowa",
        planned: "W planie",
        played: "Zagrana",
        rejected: "Odrzucona",
      },
      flagged: "Do sprawdzenia",
      duplicates: (n: number) => `Duplikat (${n})`,
      votes: (n: number) => `${n} ${plural(n, ["głos", "głosy", "głosów"])}`,
      dedication: "Dedykacja",
      openLink: (platform: string) => `Otwórz w: ${platform}`,
      platform: {
        spotify: "Spotify",
        youtube: "YouTube",
        tidal: "Tidal",
        apple_music: "Apple Music",
      },
      approve: "Zatwierdź",
      hide: "Ukryj",
      restore: "Przywróć",
      edit: "Edytuj",
      delete: "Usuń",
      setDj: "Status DJ-a",
      mergeDuplicates: "Scal duplikaty",
      mergeSelected: "Scal zaznaczone",
      mergeTitle: (n: number) =>
        `Scalić ${n} ${plural(n, ["propozycję", "propozycje", "propozycji"])}?`,
      mergeBody: (title: string) =>
        `Zostanie jedna: „${title}” (ta z największą liczbą głosów). Głosy i zgłaszający z pozostałych przejdą do niej, dedykacje zostaną dopisane.`,
      mergeConfirm: "Scal",
      merged: "Propozycje scalone.",
      deleteTitle: (n: number) =>
        n === 1 ? "Usunąć propozycję?" : `Usunąć propozycje (${n})?`,
      deleteBody: "Propozycja zniknie na zawsze, razem z głosami.",
      cancel: "Anuluj",
      actions: "Akcje propozycji",
      select: (title: string) => `Zaznacz: ${title}`,
      selectAll: "Zaznacz wszystkie na stronie",
      selected: (n: number) => `Zaznaczono: ${n}`,
      clearSelection: "Odznacz",
      done: (n: number) =>
        `Zmieniono ${n} ${plural(n, ["propozycję", "propozycje", "propozycji"])}.`,
      failed: "Nie udało się. Spróbuj ponownie.",
      add: "Dodaj utwór",
      addTitle: "Dodaj utwór",
      addHint:
        "Np. Wasza lista „musi zagrać”, życzenie przekazane przez telefon albo utwór, którego DJ ma unikać.",
      editTitle: "Edytuj utwór",
      fields: {
        kind: "Rodzaj",
        title: "Tytuł",
        artist: "Wykonawca",
        link: "Link (Spotify, YouTube, Tidal, Apple Music)",
        dedication: "Dedykacja / notatka dla DJ-a",
        requester: "Od kogo",
      },
      save: "Zapisz",
      added: "Utwór dodany.",
      saved: "Zapisano.",
      export: "Eksport CSV",
      print: "Lista do druku",
      page: (p: number, n: number) => `Strona ${p} z ${n}`,
      prev: "Poprzednia strona",
      next: "Następna strona",
      csv: {
        kind: "Rodzaj",
        moment: "Moment",
        title: "Tytuł",
        artist: "Wykonawca",
        link: "Link",
        votes: "Głosy",
        status: "Status",
        djStatus: "Status DJ-a",
        dedication: "Dedykacja / notatka",
        requester: "Od kogo",
        invitation: "Zaproszenie",
        source: "Źródło",
        createdAt: "Data",
        momentKind: "Kluczowy moment",
        surprise: "niespodzianka",
      },
      moments: {
        description:
          "Wejście, pierwszy taniec, tort, ostatnia piosenka… Goście widzą tę listę na stronie „Muzyka”. Utwór oznaczony jako niespodzianka zobaczy tylko DJ.",
        empty: "Nie dodaliście jeszcze kluczowych momentów.",
        add: "Dodaj moment",
        addTitle: "Nowy moment",
        editTitle: "Edytuj moment",
        suggestions: "Podpowiedzi",
        presets: [
          "Wejście pary młodej",
          "Pierwszy taniec",
          "Taniec z rodzicami",
          "Krojenie tortu",
          "Oczepiny",
          "Ostatnia piosenka",
        ],
        label: "Moment",
        title: "Tytuł utworu",
        artist: "Wykonawca",
        link: "Link (Spotify, YouTube, Tidal, Apple Music)",
        note: "Notatka (np. „od refrenu”, „ok. 21:00”)",
        surprise: "Niespodzianka (goście widzą tylko nazwę momentu)",
        surpriseBadge: "Niespodzianka",
        noSong: "Utwór jeszcze nie wybrany",
        moveUp: (label: string) => `Przesuń wyżej: ${label}`,
        moveDown: (label: string) => `Przesuń niżej: ${label}`,
        edit: (label: string) => `Edytuj: ${label}`,
        delete: (label: string) => `Usuń: ${label}`,
        deleteTitle: "Usunąć moment?",
        deleteBody: "Moment zniknie z listy gości i DJ-a.",
        save: "Zapisz",
        saved: "Zapisano.",
        deleted: "Moment usunięty.",
      },
      dj: {
        description:
          "Wszystko, czego potrzebuje DJ: kluczowe momenty, Wasza lista „musi zagrać”, propozycje gości według głosów i lista „nie grać”. Uwzględnia tylko zatwierdzone propozycje.",
        linkTitle: "Link dla DJ-a",
        linkHint:
          "Prywatny link tylko do odczytu, bez logowania. Działa, dopóki go nie wyłączycie albo nie wygenerujecie nowego.",
        linkOff: "Link jest wyłączony.",
        create: "Utwórz link",
        copy: "Kopiuj link",
        copied: "Skopiowano link.",
        open: "Otwórz",
        regenerate: "Wygeneruj nowy",
        regenerateTitle: "Wygenerować nowy link?",
        regenerateBody:
          "Obecny link przestanie działać. Wyślijcie DJ-owi nowy.",
        disable: "Wyłącz link",
        disableTitle: "Wyłączyć link dla DJ-a?",
        disableBody: "Obecny link przestanie działać.",
        confirm: "Potwierdź",
        filesTitle: "Pliki",
        filesHint:
          "CSV otworzycie w Excelu lub Arkuszach Google. Listę do druku zapiszecie też jako PDF.",
        summary: (moments: number, must: number, req: number, avoid: number) =>
          `${moments} ${plural(moments, ["moment", "momenty", "momentów"])} · ${must} „musi zagrać” · ${req} ${plural(req, ["propozycja", "propozycje", "propozycji"])} gości · ${avoid} „nie grać”`,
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
    dashboard: {
      rsvpProgress: (done: number, all: number) =>
        `Odpowiedziało ${done} z ${all} ${plural(all, ["gospodarstwa", "gospodarstw", "gospodarstw"])}`,
      deadline: {
        daysLeft: (n: number) =>
          `${n} ${plural(n, ["dzień", "dni", "dni"])} do terminu odpowiedzi`,
        today: "Termin odpowiedzi mija dziś",
        past: "Termin odpowiedzi minął",
      },
      todo: {
        title: "Do zrobienia",
        allDone: "Wszystko zrobione. Nic na Was nie czeka.",
        items: {
          awaiting: (n: number) =>
            `${n} ${plural(n, ["gospodarstwo", "gospodarstwa", "gospodarstw"])} bez odpowiedzi`,
          missingNames: (n: number) =>
            `${n} ${plural(n, ["gość", "gości", "gości"])} bez pełnego imienia i nazwiska`,
          guestbook: (n: number) =>
            `${n} ${plural(n, ["wpis", "wpisy", "wpisów"])} w księdze ${plural(n, ["czeka", "czekają", "czeka"])} na akceptację`,
          songs: (n: number) =>
            `${n} ${plural(n, ["prośba", "prośby", "próśb"])} o piosenkę ${plural(n, ["czeka", "czekają", "czeka"])} na akceptację`,
          notes: (n: number) =>
            `${n} ${plural(n, ["pytanie", "pytania", "pytań"])} od gości bez odpowiedzi`,
          photos: (n: number) =>
            `${n} ${plural(n, ["zdjęcie", "zdjęcia", "zdjęć"])} z błędem przetwarzania`,
          hotel: (n: number) =>
            `${n} ${plural(n, ["gospodarstwo", "gospodarstwa", "gospodarstw"])} bez przydzielonego noclegu`,
          siteReady: "Strona dla gości nie jest jeszcze oznaczona jako gotowa",
          seating: "Plan stołów nie jest jeszcze widoczny dla gości",
        },
        deadlineSuffix: (date: string) => `termin ${date}`,
      },
      tasks: {
        add: "Dodaj zadanie",
        titleLabel: "Zadanie",
        titlePlaceholder: "Np. potwierdzić degustację tortu",
        dueLabel: "Termin",
        assigneeLabel: "Kto",
        both: "Oboje",
        save: "Zapisz",
        cancel: "Anuluj",
        edit: (title: string) => `Edytuj: ${title}`,
        editTitle: "Edytuj zadanie",
        remove: (title: string) => `Usuń: ${title}`,
        deleteTitle: "Usunąć zadanie?",
        deleteBody: (title: string) =>
          `„${title}” zniknie z listy. Tej operacji nie można cofnąć.`,
        deleteConfirm: "Usuń",
        markDone: (title: string) => `Oznacz jako zrobione: ${title}`,
        undo: "Cofnij",
        done: (n: number) => `Zrobione (${n})`,
        overdue: (date: string) => `po terminie · ${date}`,
        today: "dziś",
        tomorrow: "jutro",
        titleRequired: "Wpisz, co trzeba zrobić.",
        failed: "Nie udało się zapisać. Spróbuj ponownie.",
      },
      awaiting: {
        title: "Nie odpowiedzieli",
        never: "Jeszcze nie otworzyli zaproszenia",
        opened: (n: number, date: string) => `Otwarte ${n}× · ostatnio ${date}`,
        call: (name: string) => `Zadzwoń: ${name}`,
        all: (n: number) => `Wszystkie (${n})`,
        empty: "Wszyscy odpowiedzieli.",
      },
      missingNames: {
        title: "Brakujące imiona i nazwiska",
        missing: { first: "brak imienia", last: "brak nazwiska" },
        unnamed: "gość bez imienia i nazwiska",
      },
      notes: {
        title: "Pytania i notatki od gości",
        handle: "Załatwione",
        unhandle: "Przywróć",
        handled: (n: number) => `Załatwione (${n})`,
        empty: "Brak pytań od gości.",
        failed: "Nie udało się. Spróbuj ponownie.",
        changed: "Goście właśnie zmienili tę notatkę. Pokazujemy nową wersję.",
      },
      hotel: {
        title: "Noclegi",
        summary: (households: number, people: number) =>
          `${households} ${plural(households, ["gospodarstwo", "gospodarstwa", "gospodarstw"])} · ${people} ${plural(people, ["osoba", "osoby", "osób"])}`,
        people: (n: number) => `${n} ${plural(n, ["osoba", "osoby", "osób"])}`,
        unassigned: "Brak noclegu",
        noNights: "Brak nocy",
        preset: "Domyślnie, bez odpowiedzi",
        manage: "Przydziel noclegi",
        empty: "Nikt nie potrzebuje noclegu.",
      },
      catering: {
        title: "Dla kuchni i sali",
        attending: (adults: number, children: number) =>
          `Będą: ${adults + children} (dorośli ${adults}, dzieci ${children})`,
        declined: (n: number) => `nie będą: ${n}`,
        pending: (n: number) => `bez odpowiedzi: ${n}`,
        diets: "Diety",
        allergies: "Alergie",
        noAllergies: "Brak zgłoszonych alergii.",
        highChairs: (n: number) => `Krzesełka do karmienia: ${n}`,
        noEvents: "Brak wydarzeń.",
      },
    },
    invitations: {
      add: "Dodaj zaproszenie",
      newTitle: "Nowe zaproszenie",
      editTitle: "Edycja zaproszenia",
      backToList: "Wszystkie zaproszenia",
      qrMenu: "Kod QR",
      export: "Lista gości (CSV)",
      csv: {
        invitation: "Zaproszenie",
        firstName: "Imię",
        lastName: "Nazwisko",
        child: "Dziecko",
        childAge: "Wiek dziecka",
        plusOne: "Osoba towarzysząca",
        status: "Status",
        notInvited: "Nie zaproszono",
        diet: "Dieta",
        allergies: "Alergie i nietolerancje",
        highChair: "Krzesełko do karmienia",
        guestNotes: "Uwagi gościa",
        table: "Stół",
        hotel: "Nocleg",
        hotelYes: "Potrzebny",
        hotelNo: "Niepotrzebny",
        noAnswer: "Brak odpowiedzi",
        householdNote: "Uwagi gospodarstwa",
        yes: "Tak",
        no: "Nie",
      },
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
        guestsWithCompanions: "z os. tow.",
        attending: "Będą",
        declined: "Nie będą",
        pending: "Bez odpowiedzi",
        hotel: "Potrzebują noclegu",
        hotelHint: (n: number, preset: number) =>
          `${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])}` +
          (preset > 0 ? ` + ${preset} wstępnie` : ""),
        responded: (n: number, total: number) =>
          `${n} z ${total} odpowiedziało`,
        opened: (n: number, total: number) => `${n} z ${total} otworzyło link`,
      },
      search: "Szukaj",
      searchPlaceholder: "Nazwisko, imię, kod, e-mail…",
      statusLabel: "Status",
      eventLabel: "Wydarzenie",
      allEvents: "Wszystkie wydarzenia",
      groupLabel: "Grupa",
      allGroups: "Wszystkie grupy",
      noGroup: "Bez grupy",
      view: {
        label: "Widok listy",
        table: "Tabela",
        groups: "Grupy",
      },
      groups: {
        add: "Nowa grupa",
        addTitle: "Nowa grupa",
        editTitle: "Edycja grupy",
        name: "Nazwa grupy",
        nameHint: "Np. Rodzina Pana Młodego, Znajomi ze studiów",
        color: "Kolor",
        colors: {
          sage: "Zielony",
          teal: "Morski",
          sky: "Błękitny",
          indigo: "Granatowy",
          plum: "Fioletowy",
          rose: "Malinowy",
          amber: "Bursztynowy",
          slate: "Szary",
          brown: "Brązowy",
          orange: "Pomarańczowy",
          yellow: "Żółty",
          lime: "Limonkowy",
          cyan: "Turkusowy",
          blue: "Niebieski",
          violet: "Lawendowy",
          pink: "Różowy",
        },
        save: "Zapisz",
        create: "Utwórz grupę",
        saving: "Zapisywanie…",
        invalid: "Popraw zaznaczone pola.",
        notFound: "Ta grupa już nie istnieje.",
        edit: "Edytuj grupę",
        moveUp: "Przenieś wyżej",
        moveDown: "Przenieś niżej",
        delete: "Usuń grupę",
        deleteTitle: "Usunąć grupę?",
        deleteBody: (name: string, n: number) =>
          n === 0
            ? `Grupa „${name}” jest pusta i zostanie usunięta.`
            : `Grupa „${name}” zostanie usunięta. ${n} ${plural(n, ["zaproszenie trafi", "zaproszenia trafią", "zaproszeń trafi"])} do „Bez grupy”; same zaproszenia zostają.`,
        deleteConfirm: "Tak, usuń grupę",
        menu: (name: string) => `Akcje grupy: ${name}`,
        summary: (invitations: number, guests: number) =>
          `${invitations} ${plural(invitations, ["zaproszenie", "zaproszenia", "zaproszeń"])} · ${guests} ${plural(guests, ["gość", "gości", "gości"])}`,
        progress: (attending: number, declined: number, pending: number) =>
          `Będzie ${attending}, nie będzie ${declined}, bez odpowiedzi ${pending}`,
        legendAttending: (n: number) => `${n} będzie`,
        legendDeclined: (n: number) => `${n} nie będzie`,
        legendPending: (n: number) => `${n} bez odpowiedzi`,
        empty: "Ta grupa jest pusta.",
        emptyHint:
          "Zaznacz zaproszenia i przenieś je tutaj albo wybierz grupę w edycji zaproszenia.",
        ungroupedHint: "Zaproszenia, którym nie przypisano jeszcze grupy.",
        introTitle: "Podzielcie gości na grupy",
        introBody:
          "Np. rodzina Panny Młodej, rodzina Pana Młodego, przyjaciele, praca. Grupy widzicie tylko wy, w panelu.",
        moveTo: "Przenieś do grupy",
        selectInvitation: (name: string) => `Zaznacz: ${name}`,
        selectSection: (name: string) => `Zaznacz wszystkie w grupie: ${name}`,
        selected: (n: number) =>
          `Zaznaczono ${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])}`,
        clearSelection: "Odznacz",
        newAndMove: "Nowa grupa…",
        subgroup: "Podgrupa",
        subgroupNew: "Nowa podgrupa",
        subgroupNone: "Bez podgrupy",
        subgroupColor: "Kolor podgrupy",
        colorChosen: (color: string) => `${color} (wybrany)`,
        subgroupOneGroup:
          "Podgrupa powstaje w jednej grupie: zaznacz zaproszenia z tej samej.",
        subgroupLabel: (color: string, first: string) =>
          `Podgrupa, ${color.toLowerCase()}: ${first}`,
        subgroupMenu: (first: string) => `Akcje podgrupy: ${first}`,
        subgroupMoreNames: (first: string, n: number) => `${first} i ${n} in.`,
        subgroupResponded: (n: number, total: number) =>
          `Odpowiedzi: ${n} z ${total}`,
        subgroupDissolve: "Rozwiąż podgrupę",
        subgroupDrag: "Przeciągnij, żeby zmienić kolejność",
        subgroupDropOut: "Upuść tutaj, żeby wyjąć z podgrupy",
        tileEarlier: "Przesuń wcześniej",
        tileLater: "Przesuń dalej",
        moved: (n: number, group: string) =>
          `${n} ${plural(n, ["zaproszenie", "zaproszenia", "zaproszeń"])} → ${group}`,
        moveFailed:
          "Nie udało się przenieść. Odśwież stronę i spróbuj ponownie.",
      },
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
        group: "Grupa",
        groupHint: "Tylko do porządkowania listy w panelu.",
        groupNone: "Bez grupy",
        noGroups: "Grupy dodasz w widoku Grupy na liście zaproszeń.",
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
          "Goście jeszcze nie otworzyli zaproszenia. Możecie wpisać odpowiedzi za nich.",
        openedNoAnswer:
          "Goście otworzyli zaproszenie, ale jeszcze nie odpowiedzieli. Możecie wpisać odpowiedzi za nich.",
        editHint:
          "Zmiany zapisują się od razu i goście zobaczą je na swoim zaproszeniu.",
        allAttending: "Wszyscy będą",
        allDeclined: "Nikt nie będzie",
        pendingShort: "Brak odp.",
        presenceFor: (guest: string, event: string) =>
          `Obecność: ${guest}, ${event}`,
        addPlusOne: "Dodaj osobę",
        removePlusOne: "Usuń osobę",
        nights: "Na które noce?",
        presetShown:
          "To wasze wstępne ustawienie. Goście jeszcze nie odpowiedzieli.",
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
        logistics: "Nocleg i dojazd",
        transport: "Dojazd",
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

  privacyPage: {
    title: "Prywatność i dane osobowe",
    lead: "Krótko i po ludzku: jakie dane zbieramy na tej stronie, po co i jak długo je trzymamy.",
    updated: "Ostatnia aktualizacja: 8 grudnia 2026 r.",
    summaryTitle: "W skrócie",
    summary: (purgeDate: string) => [
      "Dane służą wyłącznie organizacji naszego wesela.",
      "Nie sprzedajemy ich, nie pokazujemy reklam i nie używamy narzędzi analitycznych ani śledzących ciasteczek.",
      `Kontakt, dietę i alergie usuniemy najpóźniej ${purgeDate}.`,
      "W każdej chwili możesz poprosić o wgląd w swoje dane, ich poprawienie lub usunięcie.",
    ],
    controller: {
      title: "Kto odpowiada za dane",
      body: (couple: string) =>
        `Administratorem danych są ${couple}, czyli para młoda, która prowadzi tę stronę prywatnie, dla swoich gości.`,
      contactLead: "W sprawie danych możesz się z nami skontaktować:",
      contactFallback:
        "W sprawie danych porozmawiaj z nami osobiście albo zadzwoń pod numer podany na zaproszeniu.",
      call: (name: string, phone: string) => `${name}: ${phone}`,
    },
    data: {
      title: "Jakie dane przetwarzamy",
      items: [
        {
          term: "Imiona i nazwiska",
          desc: "wpisane przez nas na podstawie listy gości, żeby przygotować zaproszenia.",
        },
        {
          term: "Odpowiedź na zaproszenie",
          desc: "obecność na poszczególnych częściach uroczystości, osoba towarzysząca, dzieci i ich wiek, nocleg, dojazd oraz uwagi do nas.",
        },
        {
          term: "Dieta i alergie",
          desc: "jeśli je podasz. Informacja o alergii lub nietolerancji może dotyczyć zdrowia, dlatego traktujemy ją szczególnie ostrożnie.",
        },
        {
          term: "E-mail i numer telefonu",
          desc: "tylko jeśli je podasz, żeby dostawać powiadomienia. Zapisujemy też, kiedy wyrażono zgodę.",
        },
        {
          term: "Zdjęcia, wpisy w księdze gości i propozycje piosenek",
          desc: "jeśli je dodasz, razem z imieniem lub podpisem. Oryginały zdjęć mogą zawierać dane z aparatu (np. datę i miejsce wykonania). Na stronie pokazujemy wyłącznie kopie bez tych danych.",
        },
        {
          term: "Dane techniczne",
          desc: "kiedy i ile razy otwarto zaproszenie (żebyśmy wiedzieli, że dotarło) oraz adres IP, który serwer przetwarza chwilowo, by chronić stronę przed nadużyciami.",
        },
      ],
    },
    purposes: {
      title: "Po co i na jakiej podstawie",
      items: [
        "Organizacja przyjęcia i kontakt z gośćmi (lista gości, potwierdzenia, rozsadzenie, noclegi, dojazd): nasz prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO).",
        "Powiadomienia e-mail i SMS: Twoja zgoda (art. 6 ust. 1 lit. a RODO).",
        "Dieta i alergie: Twoja wyraźna zgoda, którą wyrażasz, wpisując te informacje (art. 9 ust. 2 lit. a RODO). Używamy ich tylko po to, by przygotować bezpieczny posiłek.",
        "Zdjęcia, księga gości i muzyka: Twoja zgoda, wyrażona przez dodanie treści (art. 6 ust. 1 lit. a RODO).",
      ],
      voluntary:
        "Podanie danych jest dobrowolne. Bez odpowiedzi na zaproszenie trudniej nam będzie wszystko przygotować, ale zawsze możesz ustalić szczegóły z nami osobiście.",
    },
    recipients: {
      title: "Komu przekazujemy dane",
      venue:
        "Obsłudze sali i kateringowi: liczbę gości, imiona potrzebne do rozsadzenia oraz informacje o diecie i alergiach, bez danych kontaktowych.",
      hotels:
        "Hotelom: imiona i nazwiska osób, dla których rezerwujemy nocleg.",
      dj: "DJ-owi: listę propozycji piosenek z imieniem osoby, która je zgłosiła.",
      hosting:
        "Firmie hostingowej, na której serwerze działa strona, wyłącznie jako miejscu przechowywania danych.",
      email:
        "Firmie Resend (USA), która wysyła nasze e-maile, tylko adresy osób, które się na nie zgodziły. Przekazanie danych poza Europejski Obszar Gospodarczy odbywa się z zabezpieczeniami wymaganymi przez RODO.",
      sms: "Operatorowi bramki SMSAPI.pl (Polska), który wysyła nasze SMS-y, tylko numery osób, które się na nie zgodziły.",
      guests:
        "Innym gościom: tylko to, co dodajesz do wspólnych miejsc, czyli zdjęcia, wpisy w księdze gości i propozycje piosenek. Twojej odpowiedzi, diety ani kontaktu inni goście nie widzą.",
      noThirdParty:
        "Strona nie łączy się z zewnętrznymi serwisami: nie ma na niej reklam, analityki ani wtyczek mediów społecznościowych, a czcionki są na naszym serwerze.",
    },
    retention: {
      title: "Jak długo przechowujemy dane",
      contact: (purgeDate: string, days: number) =>
        `E-mail, telefon, dietę, alergie, uwagi z odpowiedzi i historię wysłanych powiadomień usuniemy najpóźniej ${purgeDate}, czyli ${days} dni po weselu.`,
      names:
        "Z listy gości zostawimy tylko imię i inicjał nazwiska, na pamiątkę i do podziękowań.",
      keepsakes:
        "Zdjęcia, wpisy w księdze gości i propozycje piosenek zostają jako pamiątka z wesela, dopóki nie poprosisz o ich usunięcie. Wpisy z „kapsuły czasu” otworzymy w pierwszą rocznicę ślubu.",
      backups:
        "Kopie zapasowe strony (zaszyfrowane) nadpisują się same, więc usunięte dane znikają także z nich, w ciągu około pół roku.",
    },
    rights: {
      title: "Twoje prawa",
      items: [
        "dostępu do swoich danych i otrzymania ich kopii,",
        "poprawienia danych (większość zmienisz samodzielnie w odpowiedzi na zaproszenie),",
        "usunięcia danych,",
        "ograniczenia przetwarzania,",
        "przeniesienia danych,",
        "sprzeciwu wobec przetwarzania opartego na naszym uzasadnionym interesie,",
        "cofnięcia zgody w dowolnym momencie, np. usuwając e-mail lub numer w „Powiadomieniach” na zaproszeniu. Nie wpływa to na to, co zrobiliśmy wcześniej.",
      ],
      lead: "Masz prawo do:",
      howTo:
        "Wystarczy, że napiszesz lub zadzwonisz do nas. Nie podejmujemy decyzji w sposób zautomatyzowany i nikogo nie profilujemy.",
      complaint:
        "Jeśli uznasz, że przetwarzamy dane niezgodnie z prawem, możesz złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa).",
      uodoLink: "uodo.gov.pl",
    },
    cookies: {
      title: "Ciasteczka i pamięć przeglądarki",
      body: "Używamy jednego niezbędnego ciasteczka, które po zeskanowaniu kodu QR pamięta Twoje zaproszenie, żeby nie trzeba było się logować. Strona może też zapisać część treści w pamięci przeglądarki, żeby działała bez internetu. Nie używamy ciasteczek reklamowych ani analitycznych, więc nie prosimy o zgodę na nie.",
    },
  },

  musicSheet: {
    title: "Lista dla DJ-a",
    metaTitle: "Lista dla DJ-a",
    print: "Drukuj lub zapisz jako PDF",
    back: "Wróć do muzyki",
    hint: "W oknie drukowania wybierz „Zapisz jako PDF”, aby wysłać listę DJ-owi.",
    readOnly:
      "Lista tylko do odczytu, przygotowana przez parę młodą. Odśwież stronę, aby zobaczyć najnowsze zmiany.",
    updated: (date: string) => `Stan na ${date}`,
    moments: "Kluczowe momenty",
    mustPlay: "Musi zagrać",
    requests: "Propozycje gości",
    requestsHint: "Od najczęściej wybieranych.",
    doNotPlay: "Proszę nie grać",
    none: "Brak.",
    noSong: "utwór do ustalenia",
    surprise: "niespodzianka, nie zdradzać gościom",
    votes: (n: number) => `${n} ${plural(n, ["głos", "głosy", "głosów"])}`,
    from: (name: string) => `od: ${name}`,
    status: {
      new: "",
      planned: "w planie",
      played: "zagrane",
      rejected: "odrzucone",
    },
    invalidTitle: "Link nieaktualny",
    invalidBody:
      "Ten link do listy muzyki już nie działa. Poproś parę młodą o nowy.",
    limitedTitle: "Spróbuj za chwilę",
    limitedBody: "Zbyt wiele prób otwarcia linku. Spróbuj ponownie później.",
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

  /**
   * Outgoing e-mails and SMS (rendered by the worker). SMS texts stay within
   * GSM-7 once diacritics are stripped (plain "-", no "–"), or each message
   * costs 70-char UCS-2 segments.
   */
  notifications: {
    attending: "będzie",
    declined: "nie będzie",
    pending: "brak odpowiedzi",
    guestLine: (name: string, answers: string) => `${name}: ${answers}`,
    eventAnswer: (event: string, answer: string) => `${event} – ${answer}`,
    signOff: "Do zobaczenia!",
    footer:
      "Dostajesz tę wiadomość, bo zgodziłeś(-aś) się na powiadomienia na stronie zaproszenia. Możesz to zmienić tam w każdej chwili.",
    openInvitation: "Otwórz zaproszenie",
    confirmation: {
      subject: (couple: string) => `Dziękujemy za odpowiedź – ${couple}`,
      preview: "Dziękujemy za potwierdzenie obecności",
      intro: "dziękujemy za odpowiedź! Oto, co zapisaliśmy:",
      changeUntil: (date: string) =>
        `Odpowiedź możecie zmienić do ${date} na stronie zaproszenia:`,
      change: "Odpowiedź możecie zmienić na stronie zaproszenia:",
      sms: (couple: string, link: string) =>
        `Dziękujemy za odpowiedź na zaproszenie! Podgląd i zmiany: ${link} - ${couple}`,
    },
    reminder: {
      subject: (date: string) =>
        `Przypomnienie: prosimy o odpowiedź do ${date}`,
      preview: "Czekamy na Waszą odpowiedź",
      body: (weddingDate: string, deadline: string) =>
        `nie mamy jeszcze Waszej odpowiedzi na zaproszenie na nasz ślub ${weddingDate}. Prosimy o potwierdzenie obecności do ${deadline}. Wystarczy jedno kliknięcie:`,
      sms: (couple: string, deadline: string, link: string) =>
        `Przypominamy o potwierdzeniu obecności na naszym ślubie do ${deadline}: ${link} - ${couple}`,
    },
    thankYou: {
      subject: (couple: string) => `Dziękujemy! – ${couple}`,
      preview: "Dziękujemy, że byliście z nami",
      body: "dziękujemy, że byliście z nami w tym wyjątkowym dniu. Zdjęcia i księgę gości znajdziecie na stronie:",
      signOff: "Ściskamy,",
      sms: (couple: string, link: string) =>
        `Dziękujemy, że byliście z nami! Zdjęcia i księga gości: ${link} - ${couple}`,
    },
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
