import { CHAPTERS } from "../data/curriculum.js";
import {
  VoiceRecorder,
  isRecorderSupported,
  speakDutch,
  stopSpeaking,
} from "../speech.js";
import {
  deleteNotebookEntry,
  exportUserData,
  getState,
  importUserData,
  saveNotebookEntry,
  touchActivity,
} from "../store.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const B1_CONNECTORS = [
  "aan de ene kant",
  "aan de andere kant",
  "eerlijk gezegd",
  "even denken hoor",
  "wat mij vooral opvalt",
  "wat mij opvalt",
  "in mijn land",
  "volgens mij",
  "omdat",
  "hoewel",
  "terwijl",
  "zodat",
  "behalve",
  "eigenlijk",
  "namelijk",
  "daarom",
  "toen",
  "maar",
  "want",
  "dus",
  "dat",
  "of",
];

function highlightConnectors(text) {
  let html = escapeHtml(text);
  // Sort longest first so multi-word chunks highlight cleanly
  const sorted = [...B1_CONNECTORS].sort((a, b) => b.length - a.length);
  for (const term of sorted) {
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b(${escapedTerm})\\b`, "gi");
    html = html.replace(re, `<span class="connector-hl">$1</span>`);
  }
  return html;
}

export function renderNotebookView(container, ctx, params = {}) {
  const state = getState();
  let chapterFilter =
    params.filter && ["ALL", "H3", "KLAS", "H1", "H2", "H4"].includes(params.filter)
      ? params.filter
      : "ALL";
  let selectedId = state.notebook[0]?.id || null;
  let editingNew = false;

  const recorder = new VoiceRecorder();
  let isRecording = false;
  let recordedUrl = null;
  let recError = "";

  function getEntries() {
    const all = getState().notebook;
    if (chapterFilter === "ALL") return all;
    return all.filter((n) => n.chapter === chapterFilter);
  }

  function currentEntry() {
    if (editingNew) {
      return {
        id: null,
        chapter: "H3",
        title: "",
        prompt: "",
        dutchText: "",
        englishNotes: "",
      };
    }
    const list = getEntries();
    return list.find((e) => e.id === selectedId) || list[0] || getState().notebook[0];
  }

  function render() {
    const list = getEntries();
    const entry = currentEntry();
    if (!editingNew && entry) selectedId = entry.id;
    const ch = entry ? CHAPTERS[entry.chapter] || CHAPTERS.H3 : CHAPTERS.H3;

    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Mijn Zinnenboek (Lesvoorbereiding)</h1>
            <p class="page-subtitle">
              Bereid jouw persoonlijke antwoorden vóór de les voor. Luister naar je eigen tekst, spreek hem hardop in, en zie welke B1-verbindingswoorden je gebruikt.
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-accent" id="nb-new-btn">+ Nieuw eigen verhaal</button>
          </div>
        </div>

        <div class="filter-pills">
          ${[
            ["ALL", "Alles"],
            ["H3", "H3: In Nederland ★"],
            ["KLAS", "Klas-Survival"],
            ["H1", "H1"],
            ["H2", "H2"],
            ["H4", "H4"],
          ]
            .map(
              ([code, label]) => `
              <button type="button"
                class="pill-btn ${chapterFilter === code ? "active" : ""} ${code === "H3" ? "h3-highlight" : ""}"
                data-nb-filter="${code}">${label}</button>`
            )
            .join("")}
        </div>

        <div class="grid-2" style="grid-template-columns: minmax(250px, 0.85fr) minmax(0, 1.5fr); align-items:start">
          <!-- Entry List -->
          <div class="card stack-sm" style="padding:14px">
            <div style="font-weight:700;color:var(--ink);font-size:14px;padding:4px 6px">
              Voorbereide antwoorden (${list.length})
            </div>
            ${list
              .map(
                (item) => `
              <button type="button" class="nav-item ${!editingNew && item.id === entry?.id ? "active" : ""}"
                data-nb-select="${item.id}" style="justify-content:space-between;padding:10px">
                <span style="font-size:13.5px">${escapeHtml(item.title)}</span>
                <span style="font-size:11.5px">${item.chapter}</span>
              </button>`
              )
              .join("")}
          </div>

          <!-- Editor & Rehearsal Studio -->
          ${
            entry
              ? `
            <div class="card stack-md">
              <div class="row-between">
                <span class="badge ${ch.badgeClass}">${editingNew ? "Nieuw item" : entry.chapter}</span>
                ${
                  !editingNew
                    ? `<button type="button" class="btn btn-danger-soft btn-sm" id="nb-del-btn">Verwijderen</button>`
                    : ""
                }
              </div>

              <div class="form-row-2">
                <div class="form-group" style="margin-bottom:0">
                  <label for="nb-title">Titel</label>
                  <input id="nb-title" class="input" type="text" value="${escapeHtml(entry.title)}"
                    placeholder="bijv. Mijn mening over directheid" />
                </div>
                <div class="form-group" style="margin-bottom:0">
                  <label for="nb-chapter">Hoofdstuk</label>
                  <select id="nb-chapter" class="input">
                    ${["H3", "KLAS", "H1", "H2", "H4"]
                      .map(
                        (c) => `<option value="${c}" ${entry.chapter === c ? "selected" : ""}>${c}</option>`
                      )
                      .join("")}
                  </select>
                </div>
              </div>

              <div class="form-group" style="margin-bottom:0">
                <label for="nb-prompt">Vraag in de les (optioneel)</label>
                <input id="nb-prompt" class="input" type="text" value="${escapeHtml(entry.prompt)}"
                  placeholder="bijv. Wat vind je van Nederlandse feestdagen?" />
              </div>

              <div class="form-group" style="margin-bottom:0">
                <label for="nb-dutch">Jouw Nederlandse antwoord (3–5 zinnen)</label>
                <textarea id="nb-dutch" class="input" rows="4"
                  placeholder="Schrijf hier jouw persoonlijke antwoord...">${escapeHtml(entry.dutchText)}</textarea>
              </div>

              <!-- Highlighted Preview + Audio Rehearsal -->
              <div class="card-warm stack-sm" style="padding:14px">
                <div class="row-between">
                  <span style="font-size:12.5px;font-weight:700;color:var(--ink)">
                    ✨ B1 Verbindingswoorden gemarkeerd:
                  </span>
                  <div class="row-wrap">
                    <button type="button" class="btn btn-primary btn-sm" id="nb-listen-btn">🔊 Luister naar mijn verhaal</button>
                    ${
                      isRecorderSupported()
                        ? `<button type="button" class="btn btn-sm ${isRecording ? "btn-danger-soft recording" : "btn-secondary"} mic-btn" id="nb-rec-btn">
                            ${isRecording ? "⏹ Stop opname" : "🔴 Oefen hardop"}
                          </button>`
                        : ""
                    }
                  </div>
                </div>
                <div style="font-size:15px;line-height:1.7;color:var(--ink-strong)">
                  ${entry.dutchText ? highlightConnectors(entry.dutchText) : '<span class="muted-text">Begin met typen om je B1-woorden te zien...</span>'}
                </div>
                ${recError ? `<div class="help-text" style="color:var(--danger)">${escapeHtml(recError)}</div>` : ""}
                ${
                  recordedUrl
                    ? `<audio controls src="${recordedUrl}" style="height:34px;width:100%;margin-top:4px"></audio>`
                    : ""
                }
              </div>

              <div class="form-group" style="margin-bottom:0">
                <label for="nb-notes">Engelse notities / geheugensteuntje</label>
                <input id="nb-notes" class="input" type="text" value="${escapeHtml(entry.englishNotes)}"
                  placeholder="bijv. Remember inversion after 'In mijn land...'" />
              </div>

              <div class="row-between">
                <span class="muted-text" style="font-size:12.5px">Wordt lokaal bewaard in je browser.</span>
                <button type="button" class="btn btn-success" id="nb-save-btn">💾 Opslaan (+8 XP)</button>
              </div>
            </div>`
              : ""
          }
        </div>

        <!-- Backup Export / Import -->
        <section class="card row-between">
          <div>
            <strong style="color:var(--ink)">Back-up van jouw voortgang & kaarten</strong>
            <div class="muted-text" style="font-size:13px">
              Exporteer je SRS-voortgang, eigen kaarten en zinnenboek als JSON-bestand.
            </div>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-secondary btn-sm" id="export-json-btn">⬇ Exporteer back-up</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer">
              ⬆ Importeer back-up
              <input type="file" id="import-json-input" accept="application/json" hidden />
            </label>
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll("[data-nb-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chapterFilter = btn.dataset.nbFilter;
        editingNew = false;
        render();
      });
    });

    container.querySelectorAll("[data-nb-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingNew = false;
        selectedId = btn.dataset.nbSelect;
        recordedUrl = null;
        render();
      });
    });

    container.querySelector("#nb-new-btn")?.addEventListener("click", () => {
      editingNew = true;
      recordedUrl = null;
      render();
    });

    container.querySelector("#nb-listen-btn")?.addEventListener("click", () => {
      const text = container.querySelector("#nb-dutch")?.value || "";
      if (!text.trim()) return;
      const { voiceURI, rate } = getState().settings;
      speakDutch(text, { voiceURI, rate });
    });

    container.querySelector("#nb-rec-btn")?.addEventListener("click", async () => {
      recError = "";
      if (isRecording) {
        recordedUrl = await recorder.stop();
        isRecording = false;
        touchActivity({ secondsSpoken: 20, xpGain: 10 });
        render();
      } else {
        try {
          await recorder.start();
          isRecording = true;
          render();
        } catch (err) {
          recError = err.message || "Microfoon niet beschikbaar.";
          isRecording = false;
          render();
        }
      }
    });

    container.querySelector("#nb-save-btn")?.addEventListener("click", () => {
      const title = container.querySelector("#nb-title")?.value.trim();
      const chapter = container.querySelector("#nb-chapter")?.value || "H3";
      const prompt = container.querySelector("#nb-prompt")?.value.trim() || "";
      const dutchText = container.querySelector("#nb-dutch")?.value.trim() || "";
      const englishNotes = container.querySelector("#nb-notes")?.value.trim() || "";

      if (!title || !dutchText) {
        ctx.showToast("Vul minimaal een titel en Nederlandse tekst in.");
        return;
      }

      saveNotebookEntry({
        id: editingNew ? null : entry.id,
        chapter,
        title,
        prompt,
        dutchText,
        englishNotes,
      });
      editingNew = false;
      if (!selectedId) selectedId = getState().notebook[0]?.id || null;
      ctx.showToast("Opgeslagen in Mijn Zinnenboek! (+8 XP)");
      render();
    });

    container.querySelector("#nb-del-btn")?.addEventListener("click", () => {
      if (!entry?.id) return;
      deleteNotebookEntry(entry.id);
      selectedId = getState().notebook[0]?.id || null;
      ctx.showToast("Verhaal verwijderd.");
      render();
    });

    container.querySelector("#export-json-btn")?.addEventListener("click", () => {
      const data = exportUserData();
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "spreek-in-actie-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      ctx.showToast("Back-up gedownload.");
    });

    container.querySelector("#import-json-input")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        importUserData(text);
        ctx.updateSidebarStats();
        ctx.showToast("Voortgang succesvol geïmporteerd!");
        render();
      } catch (err) {
        ctx.showToast(err.message || "Importeren mislukt.");
      }
    });
  }

  render();

  return () => {
    stopSpeaking();
    recorder.dispose();
  };
}
