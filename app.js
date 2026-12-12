import {
  getDutchVoices,
  isRecorderSupported,
  isSpeechRecognitionSupported,
  isTtsSupported,
  onVoicesChanged,
  speakDutch,
  stopListening,
  stopSpeaking,
} from "./speech.js";
import {
  addCustomCard,
  computeH3Readiness,
  getDueCards,
  getState,
  subscribe,
  updateSettings,
} from "./store.js";
import { renderDashboardView } from "./views/dashboard.js";
import { renderDrillsView } from "./views/drills.js";
import { renderFlashcardsView } from "./views/flashcards.js";
import { renderNotebookView } from "./views/notebook.js";
import { renderReadingView } from "./views/reading.js";
import { renderShadowingView } from "./views/shadowing.js";
import { renderSimulatorView } from "./views/simulator.js";

const VIEWS = {
  dashboard: renderDashboardView,
  simulator: renderSimulatorView,
  reading: renderReadingView,
  shadowing: renderShadowingView,
  drills: renderDrillsView,
  flashcards: renderFlashcardsView,
  notebook: renderNotebookView,
};

let currentView = "dashboard";
let currentCleanup = null;
let onCardAddedCallback = null;

const appViewEl = document.getElementById("app-view");
const sidebarEl = document.getElementById("sidebar");
const sidebarBackdropEl = document.getElementById("sidebar-backdrop");
const toastContainerEl = document.getElementById("toast-container");

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastContainerEl.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function updateSidebarStats() {
  const state = getState();
  const readiness = computeH3Readiness();
  const due = getDueCards("ALL").length;

  const pctEl = document.getElementById("sidebar-readiness-pct");
  const barEl = document.getElementById("sidebar-readiness-bar");
  const streakEl = document.getElementById("sidebar-streak-count");
  const todayMinEl = document.getElementById("sidebar-today-min");
  const dueBadgeEl = document.getElementById("nav-due-badge");

  if (pctEl) pctEl.textContent = `${readiness}%`;
  if (barEl) barEl.style.width = `${readiness}%`;
  if (streakEl) streakEl.textContent = String(state.streak.count);
  if (todayMinEl) todayMinEl.textContent = String(Math.round(state.speakingSecondsToday / 60));

  if (dueBadgeEl) {
    if (due > 0) {
      dueBadgeEl.style.display = "inline-block";
      dueBadgeEl.textContent = String(due);
    } else {
      dueBadgeEl.style.display = "none";
    }
  }
}

function closeMobileNav() {
  sidebarEl?.classList.remove("open");
  sidebarBackdropEl?.classList.remove("open");
}

function navigate(viewName, params = {}) {
  const renderFn = VIEWS[viewName] || VIEWS.dashboard;
  if (typeof currentCleanup === "function") {
    try {
      currentCleanup();
    } catch {
      // Ignore cleanup errors
    }
    currentCleanup = null;
  }
  stopSpeaking();
  stopListening();

  currentView = viewName;
  document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  closeMobileNav();

  const ctx = {
    navigate,
    showToast,
    updateSidebarStats,
    openAddCardModal,
  };

  const cleanup = renderFn(appViewEl, ctx, params);
  if (typeof cleanup === "function") {
    currentCleanup = cleanup;
  }
  updateSidebarStats();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Voice Settings Modal ---------- */
const voiceModalEl = document.getElementById("voice-modal");
const voiceSelectEl = document.getElementById("voice-select");
const voiceHintEl = document.getElementById("voice-status-hint");
const speechCapBoxEl = document.getElementById("speech-cap-box");
let draftRate = getState().settings.rate || 0.9;

function populateVoiceModal() {
  const settings = getState().settings;
  draftRate = settings.rate || 0.9;
  const voices = getDutchVoices();

  voiceSelectEl.innerHTML = "";
  if (voices.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = isTtsSupported()
      ? "Standaard Nederlandse browserstem (nl-NL)"
      : "Tekst-naar-spraak niet ondersteund in deze browser";
    voiceSelectEl.appendChild(opt);
    voiceHintEl.textContent =
      "Geen extra nl-NL stemmen gedetecteerd. De app gebruikt automatisch nl-NL als taalcode.";
  } else {
    voices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === settings.voiceURI) opt.selected = true;
      voiceSelectEl.appendChild(opt);
    });
    voiceHintEl.textContent = `${voices.length} Nederlandse stem(men) gevonden op dit apparaat.`;
  }

  document.querySelectorAll("#rate-buttons .seg-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.rate) === Number(draftRate));
  });

  const recSupport = isSpeechRecognitionSupported();
  const audioSupport = isRecorderSupported();
  speechCapBoxEl.innerHTML = `
    <div>• <strong>Live Nederlandse transcriptie:</strong> ${
      recSupport
        ? "Beschikbaar in deze browser ✓"
        : "Niet ondersteund (gebruik Chrome of Edge voor live transcriptie; typen & woordblokjes werken overal)."
    }</div>
    <div style="margin-top:4px">• <strong>Zelf-opname (MediaRecorder):</strong> ${
      audioSupport ? "Beschikbaar ✓" : "Niet ondersteund in deze browser."
    }</div>
  `;
}

function openVoiceModal() {
  populateVoiceModal();
  voiceModalEl.hidden = false;
}

function closeVoiceModal() {
  stopSpeaking();
  voiceModalEl.hidden = true;
}

/* ---------- Add Custom Card Modal ---------- */
const cardModalEl = document.getElementById("card-modal");
const cardFormEl = document.getElementById("custom-card-form");

function openAddCardModal(onAdded) {
  onCardAddedCallback = onAdded || null;
  cardFormEl?.reset();
  cardModalEl.hidden = false;
  document.getElementById("card-dutch")?.focus();
}

function closeAddCardModal() {
  cardModalEl.hidden = true;
}

/* ---------- Init & Event Wiring ---------- */
function init() {
  // Navigation clicks
  document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.view));
  });

  // Mobile menu
  document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
    sidebarEl?.classList.toggle("open");
    sidebarBackdropEl?.classList.toggle("open");
  });
  sidebarBackdropEl?.addEventListener("click", closeMobileNav);

  // Voice modal controls
  document.getElementById("open-voice-settings")?.addEventListener("click", openVoiceModal);
  document.getElementById("mobile-voice-btn")?.addEventListener("click", openVoiceModal);
  document.getElementById("close-voice-modal")?.addEventListener("click", closeVoiceModal);
  voiceModalEl?.addEventListener("click", (e) => {
    if (e.target === voiceModalEl) closeVoiceModal();
  });

  document.querySelectorAll("#rate-buttons .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      draftRate = Number(btn.dataset.rate);
      document.querySelectorAll("#rate-buttons .seg-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.rate) === draftRate);
      });
    });
  });

  document.getElementById("test-voice-btn")?.addEventListener("click", () => {
    speakDutch(
      "Hallo! Wat mij meteen opvalt in Nederland, is dat we volgend jaar met Hoofdstuk drie beginnen.",
      {
        voiceURI: voiceSelectEl.value,
        rate: draftRate,
      }
    );
  });

  document.getElementById("save-voice-btn")?.addEventListener("click", () => {
    updateSettings({
      voiceURI: voiceSelectEl.value,
      rate: draftRate,
    });
    closeVoiceModal();
    showToast("Steminstellingen opgeslagen!");
    if (currentView === "shadowing") {
      navigate("shadowing");
    }
  });

  // Add card modal controls
  document.getElementById("close-card-modal")?.addEventListener("click", closeAddCardModal);
  document.getElementById("cancel-card-modal")?.addEventListener("click", closeAddCardModal);
  cardModalEl?.addEventListener("click", (e) => {
    if (e.target === cardModalEl) closeAddCardModal();
  });

  cardFormEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    const dutch = document.getElementById("card-dutch")?.value || "";
    const english = document.getElementById("card-english")?.value || "";
    if (!dutch.trim() || !english.trim()) return;

    addCustomCard({
      chapter: document.getElementById("card-chapter")?.value || "H3",
      category: document.getElementById("card-category")?.value || "chunk",
      dutch,
      english,
      exampleNl: document.getElementById("card-example")?.value || "",
      tip: document.getElementById("card-tip")?.value || "",
    });
    closeAddCardModal();
    showToast("Nieuwe kaart toegevoegd aan je SRS-deck!");
    updateSidebarStats();
    if (typeof onCardAddedCallback === "function") {
      onCardAddedCallback();
    }
  });

  onVoicesChanged(() => {
    if (!voiceModalEl.hidden) populateVoiceModal();
  });

  subscribe(() => updateSidebarStats());

  updateSidebarStats();
  navigate("dashboard");
}

init();
