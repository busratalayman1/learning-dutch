import { VOCAB_CARDS } from "./data/vocab.js";
import { CLASS_SCENARIOS } from "./data/speaking.js";
import { SHADOWING_TRACKS } from "./data/shadowing.js";
import { DRILL_ITEMS } from "./data/drills.js";
import { SPRINT_PLAN } from "./data/curriculum.js";
import { READING_TEXTS } from "./data/texts.js";

const STORAGE_KEY = "spreek_in_actie_v1";

export function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysToKey(dateStr, days) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

const DEFAULT_NOTEBOOK = [
  {
    id: "nb_1",
    chapter: "H3",
    title: "Wat valt mij op in Nederland?",
    prompt: "Vertel kort in de klas wat je opvalt aan de Nederlandse cultuur of gewoontes.",
    dutchText:
      "Wat mij vooral opvalt in Nederland, is dat mensen heel direct zijn. Aan de ene kant moest ik daar in het begin aan wennen, maar aan de andere kant vind ik het ook heel duidelijk. Je weet meteen waar je aan toe bent.",
    englishNotes: "Use in Hoofdstuk 3 discussion on Dutch directness (opvallen + wennen aan + aan de ene/andere kant).",
    updatedAt: todayKey(),
  },
  {
    id: "nb_2",
    chapter: "H3",
    title: "Een belangrijke feestdag in mijn land",
    prompt: "Vergelijk een feestdag uit jouw land met een Nederlandse feestdag.",
    dutchText:
      "In mijn land vieren we een heel belangrijk familiefeest waarbij iedereen samenkomt om uitgebreid te eten. In Nederland gaat dat vaak wat rustiger, behalve op Koningsdag. Dan gaat iedereen juist de straat op in oranje kleren.",
    englishNotes: "Great for Hoofdstuk 3 'Feesten' speaking exercise in a group of 4.",
    updatedAt: todayKey(),
  },
  {
    id: "nb_3",
    chapter: "H3",
    title: "Navertellen wat iemand zei (Indirecte rede)",
    prompt: "Oefen een zin om in de klas door te vertellen wat je partner/klasgenoot zei.",
    dutchText:
      "Mijn klasgenoot zei dat hij in het begin moeite had met het Nederlandse weer. Hij vroeg ook of wij in ons land vaak afspreken met een agenda, omdat hij dat hier heel grappig vindt.",
    englishNotes: "Practicing dat-clause & of-clause verb-final word order.",
    updatedAt: todayKey(),
  },
  {
    id: "nb_4",
    chapter: "KLAS",
    title: "Tijd winnen als de klas te snel gaat",
    prompt: "Wat zeg je als je de beurt krijgt en nog 3 seconden moet nadenken?",
    dutchText:
      "Even denken hoor, dat is een goede vraag. Eerlijk gezegd weet ik het nog niet helemaal zeker, maar volgens mij ligt het eraan hoe je het bekijkt.",
    englishNotes: "Keep this right next to your webcam during online lessons!",
    updatedAt: todayKey(),
  },
  {
    id: "nb_5",
    chapter: "H1",
    title: "Wie ben ik & waarom leer ik Nederlands?",
    prompt: "Snelle herhaling van Hoofdstuk 1 met inversie en 'om ... te'.",
    dutchText:
      "Twee jaar geleden ben ik naar Nederland gekomen. Ik leer nu Nederlands om beter met collega's en buren te kunnen praten. In het begin vond ik spreken best spannend, maar ik oefen nu elke dag hardop.",
    englishNotes: "Inversion ('Twee jaar geleden ben ik...') + 'om ... te' + past tense.",
    updatedAt: todayKey(),
  },
];

function createInitialState() {
  return {
    version: 1,
    streak: {
      count: 0,
      lastActiveDate: null,
    },
    speakingDate: todayKey(),
    speakingSecondsToday: 0,
    totalSpeakingSeconds: 0,
    xp: 0,
    completedDays: [],
    completedSimulations: [],
    completedReadings: [],
    completedShadowing: [],
    completedDrills: [],
    srs: {},
    customCards: [],
    notebook: DEFAULT_NOTEBOOK,
    settings: {
      voiceURI: "",
      rate: 0.9,
      exampleMode: "both",
      activeChapterFilter: "ALL",
    },
  };
}

let state = loadState();
const listeners = new Set();

function loadState() {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    const merged = {
      ...base,
      ...parsed,
      streak: { ...base.streak, ...(parsed.streak || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      srs: parsed.srs || {},
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      notebook: Array.isArray(parsed.notebook) && parsed.notebook.length ? parsed.notebook : base.notebook,
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      completedSimulations: Array.isArray(parsed.completedSimulations) ? parsed.completedSimulations : [],
      completedReadings: Array.isArray(parsed.completedReadings) ? parsed.completedReadings : [],
      completedShadowing: Array.isArray(parsed.completedShadowing) ? parsed.completedShadowing : [],
      completedDrills: Array.isArray(parsed.completedDrills) ? parsed.completedDrills : [],
    };
    if (merged.speakingDate !== todayKey()) {
      merged.speakingDate = todayKey();
      merged.speakingSecondsToday = 0;
    }
    return merged;
  } catch {
    return base;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  if (state.speakingDate !== todayKey()) {
    state.speakingDate = todayKey();
    state.speakingSecondsToday = 0;
    saveState();
  }
  return state;
}

export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  saveState();
}

export function touchActivity({ secondsSpoken = 0, xpGain = 5 } = {}) {
  const today = todayKey();
  if (state.speakingDate !== today) {
    state.speakingDate = today;
    state.speakingSecondsToday = 0;
  }

  if (state.streak.lastActiveDate !== today) {
    const yesterday = addDaysToKey(today, -1);
    if (state.streak.lastActiveDate === yesterday) {
      state.streak.count += 1;
    } else {
      state.streak.count = 1;
    }
    state.streak.lastActiveDate = today;
  }

  if (secondsSpoken > 0) {
    state.speakingSecondsToday += Math.round(secondsSpoken);
    state.totalSpeakingSeconds += Math.round(secondsSpoken);
  }
  if (xpGain > 0) {
    state.xp += xpGain;
  }
  saveState();
}

export function toggleSprintDay(dayNum) {
  const idx = state.completedDays.indexOf(dayNum);
  if (idx >= 0) {
    state.completedDays.splice(idx, 1);
  } else {
    state.completedDays.push(dayNum);
    touchActivity({ xpGain: 25 });
    return;
  }
  saveState();
}

export function markSimulationDone(id, secondsSpoken = 30) {
  if (!state.completedSimulations.includes(id)) {
    state.completedSimulations.push(id);
  }
  touchActivity({ secondsSpoken, xpGain: 20 });
}

export function markReadingDone(id, secondsSpoken = 30) {
  if (!state.completedReadings.includes(id)) {
    state.completedReadings.push(id);
  }
  touchActivity({ secondsSpoken, xpGain: 15 });
}

export function markShadowingDone(id, secondsSpoken = 45) {
  if (!state.completedShadowing.includes(id)) {
    state.completedShadowing.push(id);
  }
  touchActivity({ secondsSpoken, xpGain: 15 });
}

export function markDrillDone(id) {
  if (!state.completedDrills.includes(id)) {
    state.completedDrills.push(id);
  }
  touchActivity({ secondsSpoken: 8, xpGain: 8 });
}

/* ---------- SM-2 Spaced Repetition ---------- */
export function getAllCards() {
  return [...VOCAB_CARDS, ...state.customCards];
}

export function isCardDue(cardId) {
  const rec = state.srs[cardId];
  if (!rec) return true; // New cards are ready to learn
  return rec.dueDate <= todayKey();
}

export function getDueCards(chapterFilter = "ALL") {
  return getAllCards().filter((card) => {
    if (chapterFilter === "CUSTOM") {
      if (!card.isCustom) return false;
    } else if (chapterFilter !== "ALL" && card.chapter !== chapterFilter) {
      return false;
    }
    return isCardDue(card.id);
  });
}

/**
 * Preview next interval in days for SM-2 quality (1=Opnieuw, 2=Moeilijk, 3=Goed, 4=Makkelijk)
 */
export function previewSrsInterval(cardId, quality) {
  const rec = state.srs[cardId] || {
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
    lapses: 0,
  };

  if (quality === 1) {
    return 0; // Same session / today
  }

  const ef = Math.max(
    1.3,
    rec.easeFactor + (0.1 - (4 - quality) * (0.08 + (4 - quality) * 0.02))
  );

  if (rec.repetitions === 0) {
    if (quality === 2) return 1;
    if (quality === 3) return 1;
    return 3;
  }
  if (rec.repetitions === 1) {
    if (quality === 2) return 3;
    if (quality === 3) return 6;
    return 8;
  }
  const mult = quality === 2 ? 0.8 : quality === 4 ? 1.3 : 1;
  return Math.max(1, Math.round(rec.interval * ef * mult));
}

export function rateCard(cardId, quality) {
  const prev = state.srs[cardId] || {
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
    dueDate: todayKey(),
    lapses: 0,
  };

  const nextInterval = previewSrsInterval(cardId, quality);
  let repetitions = prev.repetitions;
  let lapses = prev.lapses || 0;
  let easeFactor = prev.easeFactor;

  if (quality === 1) {
    repetitions = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    repetitions += 1;
    easeFactor = Math.max(
      1.3,
      easeFactor + (0.1 - (4 - quality) * (0.08 + (4 - quality) * 0.02))
    );
  }

  state.srs[cardId] = {
    interval: nextInterval,
    repetitions,
    easeFactor: Number(easeFactor.toFixed(2)),
    dueDate: nextInterval === 0 ? todayKey() : addDaysToKey(todayKey(), nextInterval),
    lapses,
    lastReviewed: todayKey(),
  };

  touchActivity({ secondsSpoken: 6, xpGain: quality === 1 ? 2 : 5 });
}

export function addCustomCard({ chapter, category, dutch, english, exampleNl, tip }) {
  const id = "custom_" + Date.now();
  const card = {
    id,
    chapter,
    category,
    dutch: dutch.trim(),
    english: english.trim(),
    promptEn: english.trim(),
    exampleNl: (exampleNl || "").trim() || dutch.trim(),
    exampleEn: english.trim(),
    tip: (tip || "").trim() || "Eigen kaart uit Mijn Woordenschat",
    isCustom: true,
  };
  state.customCards.unshift(card);
  saveState();
  return card;
}

export function deleteCustomCard(cardId) {
  state.customCards = state.customCards.filter((c) => c.id !== cardId);
  delete state.srs[cardId];
  saveState();
}

/* ---------- Notebook (Mijn Zinnenboek) ---------- */
export function saveNotebookEntry(entry) {
  const idx = state.notebook.findIndex((n) => n.id === entry.id);
  const updated = {
    ...entry,
    updatedAt: todayKey(),
  };
  if (idx >= 0) {
    state.notebook[idx] = updated;
  } else {
    state.notebook.unshift({
      ...updated,
      id: "nb_" + Date.now(),
    });
  }
  touchActivity({ xpGain: 8 });
}

export function deleteNotebookEntry(id) {
  state.notebook = state.notebook.filter((n) => n.id !== id);
  saveState();
}

/* ---------- Readiness Score for Hoofdstuk 3 ---------- */
export function computeH3Readiness() {
  const h3Cards = getAllCards().filter((c) => c.chapter === "H3" || c.chapter === "KLAS");
  const h3Reviewed = h3Cards.filter((c) => Boolean(state.srs[c.id])).length;
  const vocabScore = h3Cards.length ? h3Reviewed / Math.min(25, h3Cards.length) : 0;

  const h3Sims = CLASS_SCENARIOS.filter((s) => s.chapter === "H3");
  const h3SimsDone = h3Sims.filter((s) => state.completedSimulations.includes(s.id)).length;
  const simScore = h3Sims.length ? h3SimsDone / h3Sims.length : 0;

  const h3Reads = READING_TEXTS.filter((t) => t.chapter === "H3");
  const h3ReadsDone = h3Reads.filter((t) => state.completedReadings.includes(t.id)).length;
  const readScore = h3Reads.length ? h3ReadsDone / h3Reads.length : 0;

  const h3Shadows = SHADOWING_TRACKS.filter((t) => t.chapter === "H3");
  const h3ShadowDone = h3Shadows.filter((t) => state.completedShadowing.includes(t.id)).length;
  const shadowScore = h3Shadows.length ? h3ShadowDone / h3Shadows.length : 0;

  const h3Drills = DRILL_ITEMS.filter((d) => d.chapter === "H3");
  const h3DrillsDone = h3Drills.filter((d) => state.completedDrills.includes(d.id)).length;
  const drillScore = h3Drills.length ? h3DrillsDone / Math.min(14, h3Drills.length) : 0;

  const sprintScore = SPRINT_PLAN.length ? state.completedDays.length / SPRINT_PLAN.length : 0;

  const weighted =
    Math.min(1, vocabScore) * 0.2 +
    Math.min(1, simScore) * 0.25 +
    Math.min(1, readScore) * 0.15 +
    Math.min(1, shadowScore) * 0.15 +
    Math.min(1, drillScore) * 0.15 +
    Math.min(1, sprintScore) * 0.1;

  return Math.min(100, Math.round(weighted * 100));
}

export function exportUserData() {
  return JSON.stringify(state, null, 2);
}

export function importUserData(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== "object" || !("srs" in parsed)) {
    throw new Error("Ongeldig back-upbestand.");
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  state = loadState();
  saveState();
}
