export const CHAPTERS = {
  KLAS: {
    code: "KLAS",
    title: "Klas-Survival",
    subtitle: "Vloeiend meedoen in de online les (tijd winnen & reageren)",
    status: "Altijd nodig",
    badgeClass: "badge-blue",
    focus: "Tijd winnen, reageren op klasgenoten, mening geven en verduidelijken.",
  },
  H1: {
    code: "H1",
    title: "Hoofdstuk 1 — Identiteit",
    subtitle: "Herhaling: wie ben je, verleden tijd en zinsbouw",
    status: "Herhaling",
    badgeClass: "badge-green",
    focus: "Inversie in de hoofdzin, perfectum/imperfectum, en 'om ... te + infinitief'.",
  },
  H2: {
    code: "H2",
    title: "Hoofdstuk 2 — Voeding & Gezondheid",
    subtitle: "Herhaling: leefstijl, huisarts en beleefd vragen",
    status: "Herhaling",
    badgeClass: "badge-green",
    focus: "Beleefde vragen met 'zou/zouden', en vaste voorzetsels bij werkwoorden.",
  },
  H3: {
    code: "H3",
    title: "Hoofdstuk 3 — In Nederland",
    subtitle: "Volgend jaar! Cultuur, gewoontes, feesten & indirecte rede",
    status: "Hoofdfocus",
    badgeClass: "badge-h3",
    focus: "Indirecte rede (dat / of / vraagwoord), scheidbare werkwoorden, cultuur & gewoontes.",
  },
  H4: {
    code: "H4",
    title: "Hoofdstuk 4 — Reizen",
    subtitle: "Vooruitblik: vakantie, onderweg en bijzinnen",
    status: "Vooruitblik",
    badgeClass: "badge-warn",
    focus: "Voegwoorden (omdat, hoewel, terwijl, toen) en plannen maken.",
  },
};

export const LEARNING_PILLARS = [
  {
    title: "1. Prefab Chunks (Tijd winnen)",
    tag: "Direct resultaat in de les",
    description:
      "Snelle sprekers vertalen niet woord voor woord: ze starten met vaste bouwstenen zoals 'Wat mij opvalt is dat...' of 'Even denken hoor...'. Zo koop je 3 seconden denktijd zonder stil te vallen.",
  },
  {
    title: "2. 4-3-2 Spreeksnelheid",
    tag: "Minder aarzelen",
    description:
      "Vertel hetzelfde korte verhaal 3 keer: eerst 60 sec, dan 45 sec, dan 30 sec. Je mond automatiseert de grammatica zodat je in de online les veel sneller reageert.",
  },
  {
    title: "3. Shadowing (Ritme & Zinsmelodie)",
    tag: "Natuurlijk Nederlands",
    description:
      "Luister naar een korte Nederlandse dialoog en spreek hardop mee. In Echo-modus pauzeert de app na elke zin zodat je direct het ritme en de intonatie imiteert.",
  },
  {
    title: "4. Spreekreflex Drills",
    tag: "Grammatica zonder nadenken",
    description:
      "Oefen H1-inversie, H2-voorzetsels en vooral H3-indirecte rede ('Hij zei dat...') onder lichte tijdsdruk tot het werkwoord vanzelf achteraan staat.",
  },
];

export const SPRINT_PLAN = [
  {
    day: 1,
    chapter: "KLAS",
    title: "Nooit meer stilvallen in de online les",
    subtitle: "Leer 8 klas-chunks om tijd te winnen en direct te reageren",
    durationMin: 15,
    tasks: [
      {
        label: "Leer de belangrijkste Klas-Survival chunks (SRS)",
        view: "flashcards",
        filter: "KLAS",
        btnText: "Open kaarten",
      },
      {
        label: "Lees en luister naar 'Tijd winnen' in Mijn Zinnenboek",
        view: "notebook",
        filter: "KLAS",
        btnText: "Open Zinnenboek",
      },
      {
        label: "Oefen 1 lesvraag op A2- en B1-niveau",
        view: "simulator",
        filter: "KLAS",
        btnText: "Open Lesvragen",
      },
    ],
  },
  {
    day: 2,
    chapter: "H1",
    title: "Hoofdstuk 1 Reflex: Inversie & Identiteit",
    subtitle: "Automatiseer 'Twee jaar geleden ben ik...' zonder aarzelen",
    durationMin: 15,
    tasks: [
      {
        label: "Doe 6 Inversie-drills op tempo (Spreekreflex)",
        view: "drills",
        filter: "inversie",
        btnText: "Start Drills",
      },
      {
        label: "Shadow de introductie-dialoog 'Wie ben ik?'",
        view: "shadowing",
        filter: "H1",
        btnText: "Start Shadowing",
      },
      {
        label: "Oefen H1-scenario: Jezelf voorstellen met B1-connectors",
        view: "simulator",
        filter: "H1",
        btnText: "Spreek nu",
      },
    ],
  },
  {
    day: 3,
    chapter: "H2",
    title: "Hoofdstuk 2 Reflex: Beleefd vragen & Voorzetsels",
    subtitle: "Zou ik...? / Zou u...? + vaste voorzetsels paraat hebben",
    durationMin: 15,
    tasks: [
      {
        label: "Oefen H2-voorzetsels & 'zou/zouden' in Drills",
        view: "drills",
        filter: "beleefd_voorzetsels",
        btnText: "Start Drills",
      },
      {
        label: "Herhaal H2-woordenschat & gezondheidsuitdrukkingen",
        view: "flashcards",
        filter: "H2",
        btnText: "Open kaarten",
      },
      {
        label: "Oefen H2-lesvraag: gezonde gewoontes (A2 → B1)",
        view: "simulator",
        filter: "H2",
        btnText: "Open Lesvragen",
      },
    ],
  },
  {
    day: 4,
    chapter: "H2",
    title: "H1 + H2 Vloeiendheid (4-3-2 Sprint)",
    subtitle: "Verhoog je spreeksnelheid op bekende onderwerpen",
    durationMin: 15,
    tasks: [
      {
        label: "Shadow het gesprek 'Gezond leven en de huisarts'",
        view: "shadowing",
        filter: "H2",
        btnText: "Start Shadowing",
      },
      {
        label: "Doe een 4-3-2 Spreeksprint (60s → 45s → 30s)",
        view: "simulator",
        filter: "fluency",
        btnText: "Open 4-3-2 Timer",
      },
      {
        label: "Werk je dagelijkse SRS-kaarten bij",
        view: "flashcards",
        filter: "ALL",
        btnText: "Herhaal kaarten",
      },
    ],
  },
  {
    day: 5,
    chapter: "H3",
    title: "Welkom in Hoofdstuk 3: In Nederland!",
    subtitle: "Eerste kennismaking met kernwoorden rondom cultuur & gewoontes",
    durationMin: 18,
    tasks: [
      {
        label: "Leer de eerste 10 Hoofdstuk 3 woorden & chunks",
        view: "flashcards",
        filter: "H3",
        btnText: "Open H3 Kaarten",
      },
      {
        label: "Lees 'Op Schiphol en mijn eerste week' (A2 & B1 tekst)",
        view: "reading",
        filter: "H3",
        btnText: "Lees H3 Tekst",
      },
      {
        label: "Lees het H3-voorbeeld over Nederlandse directheid",
        view: "notebook",
        filter: "H3",
        btnText: "Open Zinnenboek",
      },
    ],
  },
  {
    day: 6,
    chapter: "H3",
    title: "H3 Grammatica #1: Indirecte rede met 'dat'",
    subtitle: "Navertellen wat je klasgenoot of docent zei",
    durationMin: 18,
    tasks: [
      {
        label: "Train 'Hij zegt dat...' met het werkwoord achteraan",
        view: "drills",
        filter: "indirecte_rede",
        btnText: "Start Indirecte Rede",
      },
      {
        label: "Shadow 'Wat zei de docent?' in Echo-modus",
        view: "shadowing",
        filter: "H3",
        btnText: "Start Shadowing",
      },
      {
        label: "Herhaal alle openstaande H3-kaarten",
        view: "flashcards",
        filter: "H3",
        btnText: "Open SRS",
      },
    ],
  },
  {
    day: 7,
    chapter: "H3",
    title: "H3 Grammatica #2: Indirecte vragen ('of' & vraagwoord)",
    subtitle: "Zinnen als 'Ze vraagt of...' en 'Hij wil weten waar...'",
    durationMin: 18,
    tasks: [
      {
        label: "Oefen indirecte vragen in Spreekreflex Drills",
        view: "drills",
        filter: "indirecte_rede",
        btnText: "Start Drills",
      },
      {
        label: "Oefen lesvraag: Navertellen wat iemand zei (A2 → B1)",
        view: "simulator",
        filter: "H3",
        btnText: "Open Lesvragen",
      },
      {
        label: "Schrijf 2 eigen indirecte zinnen in Mijn Zinnenboek",
        view: "notebook",
        filter: "H3",
        btnText: "Schrijf & Luister",
      },
    ],
  },
  {
    day: 8,
    chapter: "H3",
    title: "H3 Grammatica #3: Scheidbare werkwoorden",
    subtitle: "opvallen, afspreken, meenemen, aankomen & uitnodigen",
    durationMin: 18,
    tasks: [
      {
        label: "Train scheidbare werkwoorden in hoofdzin én bijzin",
        view: "drills",
        filter: "scheidbaar",
        btnText: "Start Scheidbaar",
      },
      {
        label: "Herhaal H3-werkwoorden in Woordenschat SRS",
        view: "flashcards",
        filter: "H3",
        btnText: "Open H3 Kaarten",
      },
      {
        label: "Oefen lesvraag over je aankomst en eerste week (A2 → B1)",
        view: "simulator",
        filter: "H3",
        btnText: "Open Lesvragen",
      },
    ],
  },
  {
    day: 9,
    chapter: "H3",
    title: "H3 Spreken: Nederlandse directheid & ergernissen",
    subtitle: "Je mening geven over gewoontes zonder te twijfelen",
    durationMin: 20,
    tasks: [
      {
        label: "Lees 'Nederlandse directheid en de agenda' (A2 & B1)",
        view: "reading",
        filter: "H3",
        btnText: "Lees Tekst",
      },
      {
        label: "Lesvraag: Wat valt je op aan Nederlanders? (A2 → B1)",
        view: "simulator",
        filter: "H3",
        btnText: "Oefen Antwoord",
      },
      {
        label: "Lesvraag: Kleine ergernissen in het dagelijks leven",
        view: "simulator",
        filter: "H3",
        btnText: "Oefen Ergernis",
      },
    ],
  },
  {
    day: 10,
    chapter: "H3",
    title: "H3 Spreken: Feestdagen & Cultuur vergelijken",
    subtitle: "Vertel vol vertrouwen over feesten in jouw eigen land vs. NL",
    durationMin: 20,
    tasks: [
      {
        label: "Lees 'Feestdagen in verschillende culturen' (A2 & B1)",
        view: "reading",
        filter: "H3",
        btnText: "Lees Tekst",
      },
      {
        label: "Lesvraag: Een belangrijke feestdag vergelijken (A2 → B1)",
        view: "simulator",
        filter: "H3",
        btnText: "Open Lesvragen",
      },
      {
        label: "Personaliseer jouw feestdag-verhaal in Mijn Zinnenboek",
        view: "notebook",
        filter: "H3",
        btnText: "Bewerk Verhaal",
      },
    ],
  },
  {
    day: 11,
    chapter: "H3",
    title: "Snelheid & Ritme op Hoofdstuk 3 thema's",
    subtitle: "4-3-2 Spreeksprint zodat je zonder lange pauzes praat",
    durationMin: 18,
    tasks: [
      {
        label: "Doe een 4-3-2 Sprint over 'Wennen aan Nederland'",
        view: "simulator",
        filter: "fluency",
        btnText: "Start 4-3-2 Sprint",
      },
      {
        label: "Doe 8 gemengde Drills met de 8-seconden timer aan",
        view: "drills",
        filter: "scheidbaar",
        btnText: "Timer Drills",
      },
      {
        label: "Werk alle openstaande SRS-kaarten weg",
        view: "flashcards",
        filter: "ALL",
        btnText: "Open SRS",
      },
    ],
  },
  {
    day: 12,
    chapter: "H3",
    title: "Generale repetitie #1 (Zonder hints!)",
    subtitle: "Verberg de voorbeelden en spreek zelf je A2/B1-antwoord uit",
    durationMin: 20,
    tasks: [
      {
        label: "Lesvragen met voorbeelden verborgen ('Verberg' modus)",
        view: "simulator",
        filter: "H3",
        btnText: "Oefen Zelfstandig",
      },
      {
        label: "Shadow een H3-dialoog op 1.0× snelheid zonder Engels",
        view: "shadowing",
        filter: "H3",
        btnText: "Shadow 1.0×",
      },
      {
        label: "Oefen jouw 3 persoonlijke zinnen hardop",
        view: "notebook",
        filter: "H3",
        btnText: "Oefen Zinnenboek",
      },
    ],
  },
  {
    day: 13,
    chapter: "H3",
    title: "Generale repetitie #2: Lastige zinnen polijsten",
    subtitle: "Indirecte rede + scheidbare werkwoorden vloeiend combineren",
    durationMin: 18,
    tasks: [
      {
        label: "Herhaal fouten of lastige zinnen in Indirecte Rede",
        view: "drills",
        filter: "indirecte_rede",
        btnText: "Herhaal Drills",
      },
      {
        label: "Lesvraag: Wennen aan het Nederlandse leven (A2 → B1)",
        view: "simulator",
        filter: "H3",
        btnText: "Open Lesvragen",
      },
      {
        label: "Voeg 3 eigen nieuwe woorden toe aan je SRS-deck",
        view: "flashcards",
        filter: "H3",
        btnText: "Voeg Kaarten Toe",
      },
    ],
  },
  {
    day: 14,
    chapter: "H4",
    title: "Klaar voor de eerste les + Vooruitblik H4",
    subtitle: "Laatste check voor Hoofdstuk 3 & kennismaking met Hoofdstuk 4",
    durationMin: 15,
    tasks: [
      {
        label: "Vooruitblik: Oefen H4-bijzinnen (omdat, hoewel, terwijl)",
        view: "drills",
        filter: "bijzinnen",
        btnText: "Start H4 Drills",
      },
      {
        label: "Vooruitblik: Lees 'Met de trein op vakantie' (A2 & B1)",
        view: "reading",
        filter: "H4",
        btnText: "Lees H4 Tekst",
      },
      {
        label: "Laatste 4-3-2 zelfvertrouwen-check voor de les",
        view: "simulator",
        filter: "fluency",
        btnText: "Laatste Sprint",
      },
    ],
  },
];
