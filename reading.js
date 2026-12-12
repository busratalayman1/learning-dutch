import { CHAPTERS } from "../data/curriculum.js";
import { READING_TEXTS } from "../data/texts.js";
import { speakDutch, stopSpeaking } from "../speech.js";
import { addCustomCard, getAllCards, getState, markReadingDone } from "../store.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightKeywords(paragraph, keyWords, enabled) {
  let html = escapeHtml(paragraph);
  if (!enabled || !keyWords || !keyWords.length) return html;

  // Build search terms from keyWords (handling "de/het ..." and "a / b")
  const terms = [];
  for (const kw of keyWords) {
    const raw = kw.nl
      .replace(/^(de|het)\s+/i, "")
      .replace(/\.\.\./g, "")
      .trim();
    for (const part of raw.split("/")) {
      const clean = part.trim();
      if (clean.length >= 3) terms.push(clean);
    }
  }
  const uniqueSorted = [...new Set(terms)].sort((a, b) => b.length - a.length);
  if (!uniqueSorted.length) return html;

  const pattern = uniqueSorted
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const re = new RegExp(`\\b(${pattern})\\b`, "gi");
  return html.replace(re, `<span class="kw-hl">$1</span>`);
}

export function renderReadingView(container, ctx, params = {}) {
  let chapterFilter =
    params.filter && ["ALL", "H3", "H1", "H2", "H4"].includes(params.filter)
      ? params.filter
      : "H3";
  let selectedId = null;
  let viewMode = "parallel"; // 'parallel' | 'a2' | 'b1'
  let highlightOn = true;
  let showAnswersMap = {}; // { idx: boolean }
  let speakingLevel = null; // null | 'a2' | 'b1'

  function getFilteredTexts() {
    if (chapterFilter === "ALL") return READING_TEXTS;
    return READING_TEXTS.filter((t) => t.chapter === chapterFilter);
  }

  function currentText() {
    const list = getFilteredTexts();
    return list.find((t) => t.id === selectedId) || list[0] || READING_TEXTS[0];
  }

  function stopAudio() {
    speakingLevel = null;
    stopSpeaking();
  }

  async function playStory(level, paragraphs) {
    stopAudio();
    speakingLevel = level;
    render();
    const { voiceURI, rate } = getState().settings;
    await speakDutch(paragraphs.join(" "), { voiceURI, rate });
    if (speakingLevel === level) {
      speakingLevel = null;
      render();
    }
  }

  function cardExistsInDeck(dutchTerm) {
    const norm = dutchTerm.trim().toLowerCase();
    return getAllCards().some((c) => c.dutch.trim().toLowerCase() === norm);
  }

  function render() {
    const list = getFilteredTexts();
    const text = currentText();
    selectedId = text.id;
    const ch = CHAPTERS[text.chapter] || CHAPTERS.H3;
    const doneIds = getState().completedReadings || [];
    const isDone = doneIds.includes(text.id);

    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Leesteksten in Context (A2 & B1)</h1>
            <p class="page-subtitle">
              Lees hetzelfde verhaal op <strong>A2-niveau</strong> (duidelijk & bekend) en op <strong>B1-niveau</strong> (met de nieuwe woorden en zinsbouw uit het boek).
            </p>
          </div>
          <div class="filter-pills">
            ${[
              ["H3", "H3: In Nederland ★"],
              ["H1", "H1: Identiteit"],
              ["H2", "H2: Gezondheid"],
              ["H4", "H4: Reizen"],
              ["ALL", "Alles"],
            ]
              .map(
                ([code, label]) => `
                <button type="button"
                  class="pill-btn ${chapterFilter === code ? "active" : ""} ${code === "H3" ? "h3-highlight" : ""}"
                  data-read-filter="${code}">${label}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="grid-2" style="grid-template-columns: minmax(240px, 0.8fr) minmax(0, 1.7fr); align-items:start">
          <!-- Text Selector -->
          <div class="card stack-sm" style="padding:14px">
            <div style="font-weight:700;color:var(--ink);font-size:14px;padding:4px 6px">
              Kies een onderwerp (${list.length})
            </div>
            ${list
              .map((item) => {
                const active = item.id === text.id;
                const done = doneIds.includes(item.id);
                return `
                  <button type="button" class="nav-item ${active ? "active" : ""}" data-select-text="${item.id}"
                    style="justify-content:space-between;align-items:flex-start;padding:10px">
                    <span style="font-size:13.5px;line-height:1.35">${escapeHtml(item.title)}</span>
                    <span style="font-size:12px;flex-shrink:0">${done ? "✓" : item.chapter}</span>
                  </button>`;
              })
              .join("")}
          </div>

          <!-- Active Parallel Reading Stage -->
          <div class="card stack-md">
            <div class="row-between">
              <div>
                <div class="row-wrap" style="margin-bottom:6px">
                  <span class="badge ${ch.badgeClass}">${text.chapter} • ${escapeHtml(text.topicTag)}</span>
                  ${isDone ? `<span class="badge badge-green">✓ Gelezen</span>` : ""}
                </div>
                <h2 class="section-title" style="margin:0 0 2px">${escapeHtml(text.title)}</h2>
                <p class="muted-text" style="margin:0">${escapeHtml(text.subtitle)}</p>
              </div>
            </div>

            <!-- Controls Row -->
            <div class="row-between card-warm" style="padding:12px 14px">
              <div class="tabs-bar">
                ${[
                  ["parallel", "A2 & B1 naast elkaar"],
                  ["a2", "Alleen A2"],
                  ["b1", "Alleen B1"],
                ]
                  .map(
                    ([m, lbl]) => `
                  <button type="button" class="tab-btn ${viewMode === m ? "active" : ""}" data-read-mode="${m}">${lbl}</button>`
                  )
                  .join("")}
              </div>

              <div class="row-wrap">
                <button type="button" class="pill-btn ${highlightOn ? "active" : ""}" id="toggle-kw-hl">
                  ${highlightOn ? "✨ Kernwoorden aan" : "Kernwoorden uit"}
                </button>
                ${
                  speakingLevel
                    ? `<button type="button" class="btn btn-danger-soft btn-sm" id="stop-read-audio">⏹ Stop audio</button>`
                    : ""
                }
              </div>
            </div>

            <!-- Parallel or Single Story Columns -->
            <div class="${viewMode === "parallel" ? "parallel-grid" : "stack-md"}">
              ${
                viewMode === "parallel" || viewMode === "a2"
                  ? `
                <div class="a2-card stack-sm">
                  <div class="row-between">
                    <span class="badge badge-blue">A2 Tekst (Makkelijk & Duidelijk)</span>
                    <button type="button" class="btn btn-secondary btn-sm" id="listen-a2-text">
                      ${speakingLevel === "a2" ? "🔊 Bezig..." : "🔊 Luister A2"}
                    </button>
                  </div>
                  <div class="stack-sm" style="font-size:15px;line-height:1.68;color:var(--ink-strong)">
                    ${text.a2.paragraphs
                      .map((p) => `<p style="margin:0">${highlightKeywords(p, text.keyWords, highlightOn)}</p>`)
                      .join("")}
                  </div>
                  <div class="en-sub" style="padding-top:6px;border-top:1px dashed var(--border)">
                    <strong>Korte samenvatting:</strong> ${escapeHtml(text.a2.enSummary)}
                  </div>
                </div>`
                  : ""
              }

              ${
                viewMode === "parallel" || viewMode === "b1"
                  ? `
                <div class="b1-card stack-sm">
                  <div class="row-between">
                    <span class="badge badge-h3">B1 Tekst (Nederlands in Actie-stijl)</span>
                    <button type="button" class="btn btn-secondary btn-sm" id="listen-b1-text">
                      ${speakingLevel === "b1" ? "🔊 Bezig..." : "🔊 Luister B1"}
                    </button>
                  </div>
                  <div class="stack-sm" style="font-size:15px;line-height:1.68;color:var(--ink-strong)">
                    ${text.b1.paragraphs
                      .map((p) => `<p style="margin:0">${highlightKeywords(p, text.keyWords, highlightOn)}</p>`)
                      .join("")}
                  </div>
                  <div class="en-sub" style="padding-top:6px;border-top:1px dashed #F0D2C5">
                    <strong>Focus:</strong> ${escapeHtml(text.b1.enSummary)}
                  </div>
                </div>`
                  : ""
              }
            </div>

            <!-- Key Words in This Text -->
            <div class="card-warm stack-sm" style="padding:16px">
              <div class="row-between">
                <strong style="color:var(--ink);font-size:14.5px">📚 Woorden in deze tekst</strong>
                <span class="muted-text" style="font-size:12.5px">Voeg onbekende woorden met één klik toe aan je SRS-kaarten</span>
              </div>
              <div class="grid-2" style="gap:10px">
                ${text.keyWords
                  .map((kw, idx) => {
                    const alreadyAdded = cardExistsInDeck(kw.nl);
                    return `
                      <div class="dialogue-bubble row-between" style="padding:10px 12px">
                        <div style="min-width:0;flex:1">
                          <div style="font-weight:700;color:var(--ink);font-size:14px">${escapeHtml(kw.nl)}</div>
                          <div style="font-size:12.5px;color:var(--muted)">${escapeHtml(kw.en)}</div>
                          ${kw.note ? `<div style="font-size:11.5px;color:var(--accent);margin-top:2px">${escapeHtml(kw.note)}</div>` : ""}
                        </div>
                        <div class="row-wrap" style="gap:6px;flex-shrink:0">
                          <button type="button" class="btn btn-secondary btn-sm" data-say-kw="${escapeHtml(kw.nl)}" title="Uitspreken">🔊</button>
                          <button type="button" class="btn ${alreadyAdded ? "btn-ghost" : "btn-primary"} btn-sm"
                            data-add-kw="${idx}" ${alreadyAdded ? "disabled" : ""}>
                            ${alreadyAdded ? "✓ In SRS" : "+ SRS"}
                          </button>
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>
            </div>

            <!-- Discussion Questions with A2 & B1 Sample Answers -->
            <div class="stack-sm">
              <strong style="color:var(--ink);font-size:14.5px">💬 Spreekvragen bij deze tekst (voorbereiden voor de les)</strong>
              ${text.discussionQuestions
                .map((dq, idx) => {
                  const open = Boolean(showAnswersMap[idx]);
                  return `
                    <div class="dialogue-bubble stack-sm">
                      <div class="row-between">
                        <div>
                          <div style="font-weight:700;color:var(--ink-strong);font-size:15px">${idx + 1}. ${escapeHtml(dq.qNl)}</div>
                          <div class="en-sub">${escapeHtml(dq.qEn)}</div>
                        </div>
                        <div class="row-wrap">
                          <button type="button" class="btn btn-secondary btn-sm" data-say-q="${escapeHtml(dq.qNl)}">🔊 Vraag</button>
                          <button type="button" class="btn btn-primary btn-sm" data-toggle-dq="${idx}">
                            ${open ? "Verberg A2/B1 antwoorden" : "Bekijk A2 & B1 antwoord"}
                          </button>
                        </div>
                      </div>
                      ${
                        open
                          ? `
                        <div class="parallel-grid" style="margin-top:6px">
                          <div class="a2-card">
                            <span class="badge badge-blue" style="margin-bottom:6px">A2 Antwoord</span>
                            <div style="font-size:14px;font-weight:600;color:var(--ink-strong)">${escapeHtml(dq.sampleA2)}</div>
                          </div>
                          <div class="b1-card">
                            <span class="badge badge-h3" style="margin-bottom:6px">B1 Antwoord</span>
                            <div style="font-size:14px;font-weight:600;color:var(--ink-strong)">${escapeHtml(dq.sampleB1)}</div>
                          </div>
                        </div>`
                          : ""
                      }
                    </div>`;
                })
                .join("")}
            </div>

            <div class="row-between" style="padding-top:6px;border-top:1px solid var(--border)">
              <span class="muted-text" style="font-size:12.5px">Tip: lees eerst de A2-tekst, en lees daarna de B1-tekst hardop mee.</span>
              <button type="button" class="btn btn-success btn-sm" id="mark-read-done">
                ✓ Tekst gelezen (+15 XP)
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-read-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopAudio();
        chapterFilter = btn.dataset.readFilter;
        selectedId = null;
        showAnswersMap = {};
        render();
      });
    });

    container.querySelectorAll("[data-select-text]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopAudio();
        selectedId = btn.dataset.selectText;
        showAnswersMap = {};
        render();
      });
    });

    container.querySelectorAll("[data-read-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        viewMode = btn.dataset.readMode;
        render();
      });
    });

    container.querySelector("#toggle-kw-hl")?.addEventListener("click", () => {
      highlightOn = !highlightOn;
      render();
    });

    container.querySelector("#stop-read-audio")?.addEventListener("click", () => {
      stopAudio();
      render();
    });

    container.querySelector("#listen-a2-text")?.addEventListener("click", () => {
      playStory("a2", text.a2.paragraphs);
    });

    container.querySelector("#listen-b1-text")?.addEventListener("click", () => {
      playStory("b1", text.b1.paragraphs);
    });

    container.querySelectorAll("[data-say-kw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const { voiceURI, rate } = getState().settings;
        speakDutch(btn.dataset.sayKw, { voiceURI, rate });
      });
    });

    container.querySelectorAll("[data-add-kw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kw = text.keyWords[Number(btn.dataset.addKw)];
        if (!kw || cardExistsInDeck(kw.nl)) return;
        addCustomCard({
          chapter: text.chapter,
          category: "woord",
          dutch: kw.nl,
          english: kw.en,
          exampleNl: text.b1.paragraphs[0],
          tip: kw.note || `Uit leestekst: ${text.title}`,
        });
        ctx.updateSidebarStats();
        ctx.showToast(`"${kw.nl}" toegevoegd aan Woordenschat SRS!`);
        render();
      });
    });

    container.querySelectorAll("[data-say-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const { voiceURI, rate } = getState().settings;
        speakDutch(btn.dataset.sayQ, { voiceURI, rate });
      });
    });

    container.querySelectorAll("[data-toggle-dq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.toggleDq);
        showAnswersMap[idx] = !showAnswersMap[idx];
        render();
      });
    });

    container.querySelector("#mark-read-done")?.addEventListener("click", () => {
      markReadingDone(text.id);
      ctx.updateSidebarStats();
      ctx.showToast(`Tekst "${text.title}" afgerond! (+15 XP)`);
      render();
    });
  }

  render();

  return () => {
    stopAudio();
  };
}
