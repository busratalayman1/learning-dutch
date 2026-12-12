import { CHAPTERS } from "../data/curriculum.js";
import { speakDutch, stopSpeaking } from "../speech.js";
import {
  deleteCustomCard,
  getAllCards,
  getDueCards,
  getState,
  previewSrsInterval,
  rateCard,
} from "../store.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatIntervalDays(days) {
  if (days <= 0) return "Nu opnieuw";
  if (days === 1) return "1 dag";
  if (days < 30) return `${days} dagen`;
  return `${Math.round(days / 30)} mnd`;
}

export function renderFlashcardsView(container, ctx, params = {}) {
  let chapterFilter =
    params.filter && ["ALL", "KLAS", "H3", "H1", "H2", "H4", "CUSTOM"].includes(params.filter)
      ? params.filter
      : "H3";
  let mode = "study"; // 'study' | 'browse'
  let flipped = false;
  let searchQuery = "";
  let sessionQueue = [];
  let reviewedInSession = 0;

  function buildQueue() {
    const due = getDueCards(chapterFilter);
    sessionQueue = [...due];
    flipped = false;
  }

  function goNextCard() {
    if (sessionQueue.length <= 1) return;
    stopSpeaking();
    const first = sessionQueue.shift();
    sessionQueue.push(first);
    flipped = false;
    render();
  }

  function goPrevCard() {
    if (sessionQueue.length <= 1) return;
    stopSpeaking();
    const last = sessionQueue.pop();
    sessionQueue.unshift(last);
    flipped = false;
    render();
  }

  function speakCard(text) {
    const { voiceURI, rate } = getState().settings;
    speakDutch(text, { voiceURI, rate });
  }

  function handleRate(quality) {
    const card = sessionQueue[0];
    if (!card) return;
    rateCard(card.id, quality);
    reviewedInSession += 1;
    sessionQueue.shift();
    if (quality === 1) {
      // Put missed card back a few cards later in the same session
      const insertAt = Math.min(sessionQueue.length, 3);
      sessionQueue.splice(insertAt, 0, card);
    }
    flipped = false;
    ctx.updateSidebarStats();
    render();
  }

  function renderStudyMode() {
    const dueTotal = getDueCards(chapterFilter).length;
    const card = sessionQueue[0];

    if (!card) {
      const allFiltered = getAllCards().filter((c) => {
        if (chapterFilter === "CUSTOM") return Boolean(c.isCustom);
        if (chapterFilter === "ALL") return true;
        return c.chapter === chapterFilter;
      });

      return `
        <div class="card" style="text-align:center;padding:42px 24px;max-width:640px;margin:0 auto">
          <div style="font-size:40px;margin-bottom:10px">🎉</div>
          <h2 class="section-title">Alle kaarten voor vandaag zijn klaar!</h2>
          <p class="muted-text" style="margin-bottom:20px">
            Je hebt ${reviewedInSession} kaarten geoefend in deze sessie (${allFiltered.length} kaarten in dit deck).
            Kom morgen terug of oefen een ander hoofdstuk!
          </p>
          <div class="row-wrap" style="justify-content:center">
            <button type="button" class="btn btn-primary" id="srs-practice-anyway">Oefen alle ${allFiltered.length} kaarten toch opnieuw</button>
            <button type="button" class="btn btn-secondary" id="srs-open-browse">Bekijk woordenlijst</button>
          </div>
        </div>
      `;
    }

    const ch = CHAPTERS[card.chapter] || CHAPTERS.H3;
    const d1 = formatIntervalDays(previewSrsInterval(card.id, 1));
    const d2 = formatIntervalDays(previewSrsInterval(card.id, 2));
    const d3 = formatIntervalDays(previewSrsInterval(card.id, 3));
    const d4 = formatIntervalDays(previewSrsInterval(card.id, 4));

    return `
      <div class="stack-md">
        <div class="row-between" style="max-width:680px;margin:0 auto;width:100%">
          <span class="muted-text" style="font-size:13.5px">
            Nog <strong>${sessionQueue.length}</strong> te gaan (${dueTotal} gepland voor vandaag)
          </span>
          <span class="muted-text" style="font-size:12.5px">
            Sneltoetsen: Spatie = draai • P = luister • ←/→ = vorige/volgende • 1–4 = kies
          </span>
        </div>

        <div class="flashcard-stage">
          <div class="flashcard-inner ${flipped ? "flipped" : ""}" id="flashcard-el">
            <!-- Front: Active Recall Prompt -->
            <div class="flashcard-face">
              <div class="row-between">
                <span class="badge ${ch.badgeClass}">${card.chapter} • ${escapeHtml(card.category)}</span>
                <span class="muted-text" style="font-size:12.5px">Spreek het Nederlands eerst hardop!</span>
              </div>

              <div style="text-align:center;padding:18px 0">
                <div style="font-size:12.5px;text-transform:uppercase;letter-spacing:0.6px;color:var(--muted);font-weight:700;margin-bottom:8px">
                  Hoe zeg je dit in het Nederlands?
                </div>
                <div class="flashcard-main-word" style="font-size:24px">
                  ${escapeHtml(card.promptEn || card.english)}
                </div>
              </div>

              <div class="row-between">
                <span class="muted-text" style="font-size:13px">Klik op de kaart of druk op Spatie om te draaien</span>
                <button type="button" class="btn btn-secondary btn-sm" id="fc-flip-btn">Toon antwoord</button>
              </div>
            </div>

            <!-- Back: Dutch Answer + Audio + Example + Tip -->
            <div class="flashcard-face flashcard-back">
              <div class="row-between">
                <span class="badge ${ch.badgeClass}">${card.chapter} • ${escapeHtml(card.category)}</span>
                <button type="button" class="btn btn-accent btn-sm" id="fc-speak-word">🔊 Spreek uit</button>
              </div>

              <div class="stack-sm" style="padding:10px 0">
                <div class="flashcard-main-word">${escapeHtml(card.dutch)}</div>
                <div class="muted-text" style="font-size:14.5px">${escapeHtml(card.english)}</div>

                <div class="card-warm" style="padding:12px;margin-top:6px">
                  <div class="row-between" style="margin-bottom:4px">
                    <span style="font-size:11.5px;font-weight:700;color:var(--ink);text-transform:uppercase">Voorbeeld in de klas</span>
                    <button type="button" class="btn btn-secondary btn-sm" id="fc-speak-ex">🔊 Hoor zin</button>
                  </div>
                  <div style="font-size:14.5px;font-weight:600;color:var(--ink-strong)">${escapeHtml(card.exampleNl)}</div>
                  <div style="font-size:12.5px;color:var(--muted);margin-top:2px">${escapeHtml(card.exampleEn)}</div>
                </div>
              </div>

              <div style="font-size:12.5px;color:var(--accent);font-weight:600">
                💡 ${escapeHtml(card.tip)}
              </div>
            </div>
          </div>
        </div>

        <div class="row-wrap" style="justify-content:center;max-width:680px;margin:0 auto;width:100%">
          <button type="button" class="btn btn-secondary" id="fc-prev-btn" ${sessionQueue.length <= 1 ? "disabled" : ""}>
            ← Vorige
          </button>
          <button type="button" class="btn btn-primary btn-lg" id="fc-reveal-main">
            ${flipped ? "Toon voorkant (Spatie)" : "Draai kaart om (Spatie)"}
          </button>
          <button type="button" class="btn btn-secondary" id="fc-next-btn" ${sessionQueue.length <= 1 ? "disabled" : ""}>
            Volgende kaart →
          </button>
        </div>

        ${
          flipped
            ? `
          <div style="text-align:center;font-size:13px;font-weight:600;color:var(--ink);margin-top:4px">
            Hoe goed wist je dit? Kies een knop om naar de volgende kaart te gaan:
          </div>
          <div class="rating-grid" style="margin-top:8px">
            <button type="button" class="rate-btn r1" data-rate="1">
              <span class="rate-name">1. Opnieuw</span>
              <span class="rate-int">${d1}</span>
            </button>
            <button type="button" class="rate-btn r2" data-rate="2">
              <span class="rate-name">2. Moeilijk</span>
              <span class="rate-int">${d2}</span>
            </button>
            <button type="button" class="rate-btn r3" data-rate="3">
              <span class="rate-name">3. Goed</span>
              <span class="rate-int">${d3}</span>
            </button>
            <button type="button" class="rate-btn r4" data-rate="4">
              <span class="rate-name">4. Makkelijk</span>
              <span class="rate-int">${d4}</span>
            </button>
          </div>`
            : ""
        }
      </div>
    `;
  }

  function renderBrowseMode() {
    const q = searchQuery.trim().toLowerCase();
    const list = getAllCards().filter((c) => {
      if (chapterFilter === "CUSTOM" && !c.isCustom) return false;
      if (!["ALL", "CUSTOM"].includes(chapterFilter) && c.chapter !== chapterFilter) return false;
      if (!q) return true;
      return (
        c.dutch.toLowerCase().includes(q) ||
        c.english.toLowerCase().includes(q) ||
        c.exampleNl.toLowerCase().includes(q)
      );
    });

    const srsMap = getState().srs;

    return `
      <div class="card stack-md">
        <div class="row-between">
          <input type="search" id="fc-search" class="input" style="max-width:360px"
            placeholder="Zoek Nederlands of Engels woord..." value="${escapeHtml(searchQuery)}" />
          <span class="muted-text" style="font-size:13.5px">${list.length} kaarten gevonden</span>
        </div>

        <div class="stack-sm">
          ${list
            .map((c) => {
              const rec = srsMap[c.id];
              const statusBadge = rec
                ? `<span class="badge badge-green">Interval: ${rec.interval}d</span>`
                : `<span class="badge badge-neutral">Nieuw</span>`;
              return `
                <div class="dialogue-bubble row-between">
                  <div style="flex:1;min-width:220px">
                    <div class="row-wrap" style="margin-bottom:4px">
                      <strong style="color:var(--ink);font-size:15.5px">${escapeHtml(c.dutch)}</strong>
                      <span class="badge badge-blue">${c.chapter}</span>
                      ${statusBadge}
                    </div>
                    <div class="muted-text" style="font-size:13.5px">${escapeHtml(c.english)}</div>
                    <div style="font-size:13px;color:var(--text);margin-top:4px">“${escapeHtml(c.exampleNl)}”</div>
                  </div>
                  <div class="row-wrap">
                    <button type="button" class="btn btn-secondary btn-sm" data-say="${escapeHtml(c.dutch)}">🔊 Woord</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-say="${escapeHtml(c.exampleNl)}">🔊 Zin</button>
                    ${
                      c.isCustom
                        ? `<button type="button" class="btn btn-danger-soft btn-sm" data-del-card="${c.id}">Verwijder</button>`
                        : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function render() {
    const customCount = getState().customCards.length;

    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Woordenschat & Chunks (SRS)</h1>
            <p class="page-subtitle">
              Herhaal woorden en spreekchunks op het juiste moment met gespreide herhaling (SM-2). Zeg elk woord eerst hardop voordat je de kaart draait.
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-accent" id="open-add-card-btn">+ Nieuwe kaart</button>
            <div class="tabs-bar">
              <button type="button" class="tab-btn ${mode === "study" ? "active" : ""}" data-fc-mode="study">🧠 Oefenen</button>
              <button type="button" class="tab-btn ${mode === "browse" ? "active" : ""}" data-fc-mode="browse">📚 Woordenlijst</button>
            </div>
          </div>
        </div>

        <div class="filter-pills">
          ${[
            ["H3", "H3: In Nederland ★"],
            ["KLAS", "Klas-Survival"],
            ["H1", "H1: Identiteit"],
            ["H2", "H2: Gezondheid"],
            ["H4", "H4: Reizen"],
            ["CUSTOM", `Mijn kaarten (${customCount})`],
            ["ALL", "Alles"],
          ]
            .map(
              ([code, label]) => `
              <button type="button"
                class="pill-btn ${chapterFilter === code ? "active" : ""} ${code === "H3" ? "h3-highlight" : ""}"
                data-fc-filter="${code}">${label}</button>`
            )
            .join("")}
        </div>

        ${mode === "study" ? renderStudyMode() : renderBrowseMode()}
      </div>
    `;

    container.querySelector("#open-add-card-btn")?.addEventListener("click", () => {
      ctx.openAddCardModal(() => {
        buildQueue();
        render();
      });
    });

    container.querySelectorAll("[data-fc-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.fcMode;
        render();
      });
    });

    container.querySelectorAll("[data-fc-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chapterFilter = btn.dataset.fcFilter;
        buildQueue();
        render();
      });
    });

    if (mode === "study") {
      const card = sessionQueue[0];
      const flipAction = () => {
        if (!card) return;
        flipped = !flipped;
        render();
        if (flipped) speakCard(card.dutch);
      };

      container.querySelector("#flashcard-el")?.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        flipAction();
      });
      container.querySelector("#fc-flip-btn")?.addEventListener("click", flipAction);
      container.querySelector("#fc-reveal-main")?.addEventListener("click", flipAction);
      container.querySelector("#fc-prev-btn")?.addEventListener("click", goPrevCard);
      container.querySelector("#fc-next-btn")?.addEventListener("click", goNextCard);

      container.querySelector("#fc-speak-word")?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (card) speakCard(card.dutch);
      });
      container.querySelector("#fc-speak-ex")?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (card) speakCard(card.exampleNl);
      });

      container.querySelectorAll("[data-rate]").forEach((btn) => {
        btn.addEventListener("click", () => handleRate(Number(btn.dataset.rate)));
      });

      container.querySelector("#srs-practice-anyway")?.addEventListener("click", () => {
        sessionQueue = getAllCards().filter((c) => {
          if (chapterFilter === "CUSTOM") return Boolean(c.isCustom);
          if (chapterFilter === "ALL") return true;
          return c.chapter === chapterFilter;
        });
        flipped = false;
        render();
      });
      container.querySelector("#srs-open-browse")?.addEventListener("click", () => {
        mode = "browse";
        render();
      });
    } else {
      const sInput = container.querySelector("#fc-search");
      sInput?.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const nextInput = container.querySelector("#fc-search");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });

      container.querySelectorAll("[data-say]").forEach((btn) => {
        btn.addEventListener("click", () => speakCard(btn.dataset.say));
      });
      container.querySelectorAll("[data-del-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          deleteCustomCard(btn.dataset.delCard);
          buildQueue();
          ctx.showToast("Eigen kaart verwijderd.");
          render();
        });
      });
    }
  }

  function onKeyDown(e) {
    if (mode !== "study") return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const card = sessionQueue[0];
    if (!card) return;

    if (e.code === "Space") {
      e.preventDefault();
      flipped = !flipped;
      render();
      if (flipped) speakCard(card.dutch);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNextCard();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrevCard();
    } else if (e.key.toLowerCase() === "p") {
      speakCard(flipped ? card.exampleNl : card.dutch);
    } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
      handleRate(Number(e.key));
    }
  }

  window.addEventListener("keydown", onKeyDown);
  buildQueue();
  render();

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    stopSpeaking();
  };
}
