import { CHAPTERS } from "../data/curriculum.js";
import { CLASS_SCENARIOS, FLUENCY_TOPICS } from "../data/speaking.js";
import {
  VoiceRecorder,
  detectTargetWords,
  isRecorderSupported,
  isSpeechRecognitionSupported,
  speakDutch,
  startListening,
  stopListening,
  stopSpeaking,
} from "../speech.js";
import { getState, markSimulationDone, touchActivity, updateSettings } from "../store.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderSimulatorView(container, ctx, params = {}) {
  const state = getState();
  let activeTab = params.filter === "fluency" ? "fluency" : "prep";
  let chapterFilter =
    params.filter && ["ALL", "H3", "H1", "H2", "H4", "KLAS"].includes(params.filter)
      ? params.filter
      : "H3";

  let selectedScenarioId = null;
  let exampleMode = state.settings.exampleMode || "both"; // 'both' | 'a2' | 'b1' | 'hide'
  let showEnglishPrompt = true;
  let transcript = "";
  let isListening = false;
  let recHandle = null;
  let speakStartedAt = 0;
  let showFollowUp = false;
  let micError = "";

  const recorder = new VoiceRecorder();
  let isRecordingAudio = false;
  let lastAudioUrl = null;

  // 4-3-2 Fluency state
  let selectedTopicId = FLUENCY_TOPICS[0].id;
  const roundDurations = [60, 45, 30];
  let roundIdx = 0;
  let timeLeft = roundDurations[0];
  let timerId = null;
  let timerRunning = false;
  let roundResults = [];
  let fluencyTranscript = "";
  let fluencyListening = false;
  let fluencyRecHandle = null;

  function getFilteredScenarios() {
    if (chapterFilter === "ALL") return CLASS_SCENARIOS;
    return CLASS_SCENARIOS.filter((s) => s.chapter === chapterFilter);
  }

  function currentScenario() {
    const list = getFilteredScenarios();
    const found = list.find((s) => s.id === selectedScenarioId);
    if (found) return found;
    return list[0] || CLASS_SCENARIOS[0];
  }

  function stopAllAudioAndMic() {
    stopSpeaking();
    if (recHandle) {
      recHandle.stop();
      recHandle = null;
    }
    if (fluencyRecHandle) {
      fluencyRecHandle.stop();
      fluencyRecHandle = null;
    }
    stopListening();
    isListening = false;
    fluencyListening = false;
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;
  }

  function speakText(text) {
    const { voiceURI, rate } = getState().settings;
    speakDutch(text, { voiceURI, rate });
  }

  function renderPrepTab() {
    const list = getFilteredScenarios();
    const sc = currentScenario();
    selectedScenarioId = sc.id;
    const ch = CHAPTERS[sc.chapter] || CHAPTERS.H3;
    const doneList = getState().completedSimulations;
    const wordChecks = detectTargetWords(transcript, sc.targetWords);
    const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;

    return `
      <div class="stack-md">
        <!-- Chapter Filter Pills + Example Level Toggle -->
        <div class="row-between">
          <div class="filter-pills">
            ${[
              ["H3", "H3: In Nederland ★"],
              ["KLAS", "Klas-Survival"],
              ["H1", "H1: Identiteit"],
              ["H2", "H2: Gezondheid"],
              ["H4", "H4: Reizen"],
              ["ALL", "Alles"],
            ]
              .map(
                ([code, label]) => `
                <button type="button"
                  class="pill-btn ${chapterFilter === code ? "active" : ""} ${code === "H3" ? "h3-highlight" : ""}"
                  data-sim-filter="${code}">${label}</button>`
              )
              .join("")}
          </div>

          <div class="tabs-bar" title="Kies welke voorbeeldantwoorden je wilt zien">
            ${[
              ["both", "Beide (A2 & B1)"],
              ["a2", "Alleen A2"],
              ["b1", "Alleen B1"],
              ["hide", "Verberg (zelf proberen)"],
            ]
              .map(
                ([lvl, label]) => `
                <button type="button" class="tab-btn ${exampleMode === lvl ? "active" : ""}"
                  data-ex-mode="${lvl}">${label}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="grid-2" style="grid-template-columns: minmax(250px, 0.85fr) minmax(0, 1.5fr); align-items:start">
          <!-- Question List -->
          <div class="card stack-sm" style="padding:14px">
            <div style="font-weight:700;color:var(--ink);font-size:14px;padding:4px 6px">
              Lesvragen ter voorbereiding (${list.length})
            </div>
            ${list
              .map((item) => {
                const active = item.id === sc.id;
                const done = doneList.includes(item.id);
                return `
                  <button type="button" class="nav-item ${active ? "active" : ""}" data-select-sim="${item.id}"
                    style="justify-content:space-between;align-items:flex-start;padding:10px">
                    <span style="font-size:13.5px;line-height:1.35">${escapeHtml(item.title)}</span>
                    <span style="font-size:12px;flex-shrink:0">${done ? "✓" : item.chapter}</span>
                  </button>`;
              })
              .join("")}
          </div>

          <!-- Active Lesson Question + A2/B1 Examples -->
          <div class="card stack-md">
            <div class="row-between">
              <div>
                <span class="badge ${ch.badgeClass}">${escapeHtml(sc.setting)}</span>
                <h2 class="section-title" style="margin:8px 0 2px">${escapeHtml(sc.title)}</h2>
              </div>
              ${
                doneList.includes(sc.id)
                  ? `<span class="badge badge-green">✓ Voorbereid</span>`
                  : ""
              }
            </div>

            <!-- Teacher Question Bubble -->
            <div class="dialogue-bubble teacher">
              <div class="speaker-tag">
                <span>👩‍🏫 Voorbeeldvraag van de docent</span>
                <div class="row-wrap">
                  <button type="button" class="btn btn-ghost btn-sm" id="toggle-en-prompt" style="padding:4px 8px;font-size:12px">
                    ${showEnglishPrompt ? "Verberg EN" : "Toon EN"}
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" id="play-teacher-btn">🔊 Luister</button>
                </div>
              </div>
              <div class="dutch-prompt-lg">${escapeHtml(sc.teacherPromptNl)}</div>
              ${
                showEnglishPrompt
                  ? `<div class="en-sub">${escapeHtml(sc.teacherPromptEn)}</div>`
                  : ""
              }
            </div>

            <!-- A2 & B1 Example Answers -->
            ${
              exampleMode !== "hide"
                ? `
              <div class="stack-sm">
                <div class="row-between">
                  <strong style="color:var(--ink);font-size:14.5px">Voorbeeldantwoorden die je in de les kunt geven</strong>
                  <span class="muted-text" style="font-size:12.5px">Begin veilig op A2 of probeer de B1-stap</span>
                </div>

                <div class="${exampleMode === "both" ? "parallel-grid" : "stack-sm"}">
                  ${
                    exampleMode === "both" || exampleMode === "a2"
                      ? `
                    <div class="a2-card stack-sm">
                      <div class="row-between">
                        <span class="badge badge-blue">A2 Basis (veilig & duidelijk)</span>
                        <button type="button" class="btn btn-secondary btn-sm" id="play-a2-btn">🔊 Luister A2</button>
                      </div>
                      <div style="font-size:15.5px;font-weight:600;color:var(--ink-strong);line-height:1.55">
                        ${escapeHtml(sc.answerA2.nl)}
                      </div>
                      <div class="en-sub">${escapeHtml(sc.answerA2.en)}</div>
                    </div>`
                      : ""
                  }

                  ${
                    exampleMode === "both" || exampleMode === "b1"
                      ? `
                    <div class="b1-card stack-sm">
                      <div class="row-between">
                        <span class="badge badge-h3">B1 Doel (vloeiend & uitgebreid)</span>
                        <button type="button" class="btn btn-secondary btn-sm" id="play-b1-btn">🔊 Luister B1</button>
                      </div>
                      <div style="font-size:15.5px;font-weight:600;color:var(--ink-strong);line-height:1.55">
                        ${escapeHtml(sc.answerB1.nl)}
                      </div>
                      <div class="en-sub">${escapeHtml(sc.answerB1.en)}</div>
                    </div>`
                      : ""
                  }
                </div>

                <div class="info-box" style="border-color:#F0D6B8;background:#FFFBF4">
                  <strong>💡 A2 → B1 Upgrade-tip:</strong> ${escapeHtml(sc.upgradeTip)}
                </div>
              </div>`
                : `
              <div class="info-box">
                Voorbeeldantwoorden zijn verborgen. Spreek eerst jouw eigen antwoord uit en kies daarna <strong>Beide (A2 & B1)</strong> om te vergelijken!
              </div>`
            }

            <!-- Starter Chunks (A2 + B1) -->
            <div class="card-warm stack-sm" style="padding:14px">
              <div style="font-size:13px;font-weight:700;color:var(--ink)">
                🎯 Spreekdoel: <span style="font-weight:500;color:var(--text)">${escapeHtml(sc.grammarGoal)}</span>
              </div>
              <div style="font-size:12px;font-weight:700;color:var(--ink);margin-top:4px">
                A2 Startzinnen (klik om te horen & in te vullen):
              </div>
              <div class="row-wrap">
                ${sc.starterChunksA2
                  .map(
                    (chunk) => `
                  <button type="button" class="chunk-chip" data-insert-chunk="${escapeHtml(chunk)}">
                    🔊 ${escapeHtml(chunk)}
                  </button>`
                  )
                  .join("")}
              </div>
              <div style="font-size:12px;font-weight:700;color:var(--accent);margin-top:4px">
                B1 Startzinnen (als je een stapje verder wilt):
              </div>
              <div class="row-wrap">
                ${sc.starterChunksB1
                  .map(
                    (chunk) => `
                  <button type="button" class="chunk-chip" style="border-color:#EFC3B1" data-insert-chunk="${escapeHtml(chunk)}">
                    🔊 ${escapeHtml(chunk)}
                  </button>`
                  )
                  .join("")}
              </div>
            </div>

            <!-- Practice Your Own Answer -->
            <div class="stack-sm">
              <div class="row-between">
                <strong style="color:var(--ink);font-size:14.5px">Oefen jouw eigen antwoord (hardop voor de les)</strong>
                <span class="muted-text" style="font-size:12.5px">${wordCount} woorden</span>
              </div>

              <div class="row-wrap">
                <button type="button" class="btn ${isListening ? "btn-danger-soft recording" : "btn-accent"} mic-btn" id="sim-mic-btn">
                  ${isListening ? "⏹ Stop spraakherkenning" : "🎙️ Spreek live (NL transcriptie)"}
                </button>
                ${
                  isRecorderSupported()
                    ? `<button type="button" class="btn ${isRecordingAudio ? "btn-danger-soft recording" : "btn-secondary"} mic-btn" id="sim-rec-btn">
                        ${isRecordingAudio ? "⏹ Stop opname" : "🔴 Neem je stem op"}
                      </button>`
                    : ""
                }
                <button type="button" class="btn btn-ghost btn-sm" id="sim-clear-btn">Wissen</button>
              </div>

              ${
                micError
                  ? `<div class="info-box" style="border-color:#E7B6B6;background:var(--danger-soft);color:var(--danger)">${escapeHtml(micError)}</div>`
                  : ""
              }

              ${
                lastAudioUrl
                  ? `
                <div class="row-wrap info-box">
                  <span style="font-size:13px;font-weight:600">Jouw opname terugluisteren:</span>
                  <audio controls src="${lastAudioUrl}" style="height:34px;flex:1;min-width:200px"></audio>
                </div>`
                  : ""
              }

              <textarea id="sim-transcript" class="input" rows="3"
                placeholder="Spreek via de microfoon hierboven, of schrijf jouw eigen A2/B1-antwoord op en lees het hardop voor...">${escapeHtml(transcript)}</textarea>

              <div class="row-wrap">
                <span style="font-size:12.5px;color:var(--muted);font-weight:600">Handige woorden:</span>
                ${wordChecks
                  .map(
                    (w) => `
                  <span class="target-word-badge ${w.hit ? "hit" : ""}">
                    ${w.hit ? "✓ " : ""}${escapeHtml(w.word)}
                  </span>`
                  )
                  .join("")}
              </div>
            </div>

            <!-- Follow-up & Mark Done -->
            <div class="row-between" style="padding-top:6px;border-top:1px solid var(--border)">
              <button type="button" class="btn btn-secondary btn-sm" id="toggle-followup-btn">
                👩‍🏫 Mogelijke vervolgvraag van de docent
              </button>
              <button type="button" class="btn btn-success btn-sm" id="mark-sim-done-btn">
                ✓ Vraag voorbereid (+20 XP)
              </button>
            </div>

            ${
              showFollowUp
                ? `
              <div class="dialogue-bubble teacher">
                <div class="speaker-tag">
                  <span>👩‍🏫 Vervolgvraag van de docent</span>
                  <button type="button" class="btn btn-secondary btn-sm" id="play-followup-btn">🔊 Luister</button>
                </div>
                <div class="dutch-prompt-lg">${escapeHtml(sc.followUpNl)}</div>
              </div>`
                : ""
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderFluencyTab() {
    const topic = FLUENCY_TOPICS.find((t) => t.id === selectedTopicId) || FLUENCY_TOPICS[0];
    const currentDur = roundDurations[roundIdx];
    const ch = CHAPTERS[topic.chapter] || CHAPTERS.H3;

    return `
      <div class="stack-md">
        <div class="card-warm">
          <strong style="color:var(--ink)">Hoe werkt de 4-3-2 Spreeksprint?</strong>
          <p class="muted-text" style="margin:4px 0 0">
            Vertel <strong>hetzelfde verhaal</strong> 3 keer achter elkaar: eerst <strong>60 seconden</strong>, dan <strong>45 seconden</strong>, dan <strong>30 seconden</strong>.
            Zo raakt je mond gewend aan de woorden en praat je in de les zonder lange pauzes.
          </p>
        </div>

        <div class="grid-2" style="grid-template-columns: minmax(250px, 0.85fr) minmax(0, 1.5fr); align-items:start">
          <div class="card stack-sm" style="padding:14px">
            <div style="font-weight:700;color:var(--ink);font-size:14px;padding:4px 6px">
              Kies een spreekonderwerp
            </div>
            ${FLUENCY_TOPICS.map(
              (t) => `
              <button type="button" class="nav-item ${t.id === topic.id ? "active" : ""}"
                data-select-topic="${t.id}" style="justify-content:space-between;padding:10px">
                <span style="font-size:13.5px">${escapeHtml(t.title)}</span>
                <span style="font-size:11.5px">${t.chapter}</span>
              </button>`
            ).join("")}
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <div>
                <span class="badge ${ch.badgeClass}">${topic.chapter}</span>
                <h2 class="section-title" style="margin:8px 0 4px">${escapeHtml(topic.title)}</h2>
                <p class="muted-text" style="margin:0">${escapeHtml(topic.promptNl)}</p>
              </div>
              <div style="text-align:right">
                <div class="timer-display ${timeLeft <= 10 && timerRunning ? "urgent" : ""}">
                  ${String(timeLeft).padStart(2, "0")}s
                </div>
                <div class="muted-text" style="font-size:12px">
                  Ronde ${roundIdx + 1} van 3 (${currentDur}s)
                </div>
              </div>
            </div>

            <div class="card-warm" style="padding:14px">
              <div style="font-weight:700;font-size:13px;color:var(--ink);margin-bottom:6px">
                Steekwoorden (spreek deze punten langs):
              </div>
              <ul style="margin:0;padding-left:18px;font-size:14px;color:var(--text)">
                ${topic.bullets.map((b) => `<li style="margin-bottom:4px">${escapeHtml(b)}</li>`).join("")}
              </ul>
            </div>

            <div class="segmented-row">
              ${roundDurations
                .map(
                  (d, idx) => `
                <button type="button" class="seg-btn ${roundIdx === idx ? "active" : ""}" data-set-round="${idx}">
                  Ronde ${idx + 1}: ${d} sec
                </button>`
                )
                .join("")}
            </div>

            <div class="row-wrap">
              ${
                !timerRunning
                  ? `<button type="button" class="btn btn-accent btn-lg" id="fluency-start-btn">
                      ▶ Start Ronde ${roundIdx + 1} (${timeLeft}s)
                    </button>`
                  : `<button type="button" class="btn btn-danger-soft btn-lg" id="fluency-stop-btn">
                      ⏹ Stop & bewaar ronde
                    </button>`
              }
              <button type="button" class="btn btn-secondary" id="fluency-reset-btn">Reset</button>
              ${
                !isSpeechRecognitionSupported()
                  ? `<span class="muted-text" style="font-size:12.5px">Tip: spreek hardop tegen de klok (transcriptie optioneel).</span>`
                  : ""
              }
            </div>

            ${
              fluencyTranscript
                ? `
              <div class="info-box">
                <strong>Live opgevangen spraak:</strong>
                <div style="margin-top:4px">${escapeHtml(fluencyTranscript)}</div>
              </div>`
                : ""
            }

            ${
              roundResults.length
                ? `
              <div class="stack-sm">
                <strong style="color:var(--ink);font-size:14px">Jouw rondes voor dit onderwerp:</strong>
                <div class="grid-3">
                  ${roundResults
                    .map(
                      (r) => `
                    <div class="stat-tile" style="padding:12px">
                      <div style="font-weight:700;color:var(--ink)">Ronde ${r.round} (${r.duration}s)</div>
                      <div style="font-size:13px;color:var(--success);font-weight:700;margin-top:4px">
                        ${r.words > 0 ? `${r.words} woorden (${Math.round((r.words / r.duration) * 60)} wpm)` : "Voltooid hardop!"}
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>
              </div>`
                : ""
            }
          </div>
        </div>
      </div>
    `;
  }

  function finishFluencyRound() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;
    if (fluencyRecHandle) {
      fluencyRecHandle.stop();
      fluencyRecHandle = null;
    }
    fluencyListening = false;

    const dur = roundDurations[roundIdx];
    const spokenSec = Math.max(5, dur - timeLeft);
    const words = fluencyTranscript.trim() ? fluencyTranscript.trim().split(/\s+/).length : 0;
    roundResults = [
      ...roundResults.filter((r) => r.round !== roundIdx + 1),
      { round: roundIdx + 1, duration: dur, words, transcript: fluencyTranscript },
    ].sort((a, b) => a.round - b.round);

    touchActivity({ secondsSpoken: spokenSec, xpGain: 15 });
    ctx.showToast(`Ronde ${roundIdx + 1} afgerond! (+15 XP)`);

    if (roundIdx < roundDurations.length - 1) {
      roundIdx += 1;
      timeLeft = roundDurations[roundIdx];
    } else {
      timeLeft = roundDurations[roundIdx];
    }
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Lesvragen & Voorbeeldantwoorden (A2 → B1)</h1>
            <p class="page-subtitle">
              Bereid je voor op de vragen die de docent in de les kan stellen. Vergelijk een veilig <strong>A2-antwoord</strong> met een <strong>B1-antwoord</strong> en oefen hardop.
            </p>
          </div>
          <div class="tabs-bar">
            <button type="button" class="tab-btn ${activeTab === "prep" ? "active" : ""}" data-sim-tab="prep">
              💬 Lesvragen (A2 & B1)
            </button>
            <button type="button" class="tab-btn ${activeTab === "fluency" ? "active" : ""}" data-sim-tab="fluency">
              ⏱️ 4-3-2 Spreeksprint
            </button>
          </div>
        </div>

        ${activeTab === "prep" ? renderPrepTab() : renderFluencyTab()}
      </div>
    `;

    container.querySelectorAll("[data-sim-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopAllAudioAndMic();
        activeTab = btn.dataset.simTab;
        render();
      });
    });

    if (activeTab === "prep") {
      const sc = currentScenario();

      container.querySelectorAll("[data-sim-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAllAudioAndMic();
          chapterFilter = btn.dataset.simFilter;
          selectedScenarioId = null;
          transcript = "";
          showFollowUp = false;
          micError = "";
          render();
        });
      });

      container.querySelectorAll("[data-ex-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          exampleMode = btn.dataset.exMode;
          updateSettings({ exampleMode });
          render();
        });
      });

      container.querySelectorAll("[data-select-sim]").forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAllAudioAndMic();
          selectedScenarioId = btn.dataset.selectSim;
          transcript = "";
          showFollowUp = false;
          micError = "";
          lastAudioUrl = null;
          render();
        });
      });

      container.querySelector("#toggle-en-prompt")?.addEventListener("click", () => {
        showEnglishPrompt = !showEnglishPrompt;
        render();
      });

      container.querySelector("#play-teacher-btn")?.addEventListener("click", () => {
        speakText(sc.teacherPromptNl);
      });
      container.querySelector("#play-a2-btn")?.addEventListener("click", () => {
        speakText(sc.answerA2.nl);
      });
      container.querySelector("#play-b1-btn")?.addEventListener("click", () => {
        speakText(sc.answerB1.nl);
      });
      container.querySelector("#play-followup-btn")?.addEventListener("click", () => {
        speakText(sc.followUpNl);
      });

      container.querySelectorAll("[data-insert-chunk]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const chunk = btn.dataset.insertChunk;
          speakText(chunk.replace("...", ""));
          const clean = chunk.replace(/\.\.\.$/, " ");
          transcript = transcript ? `${transcript.trim()} ${clean}` : clean;
          const area = container.querySelector("#sim-transcript");
          if (area) area.value = transcript;
          render();
        });
      });

      const textArea = container.querySelector("#sim-transcript");
      textArea?.addEventListener("input", (e) => {
        transcript = e.target.value;
        const checks = detectTargetWords(transcript, sc.targetWords);
        container.querySelectorAll(".target-word-badge").forEach((el, i) => {
          if (!checks[i]) return;
          el.classList.toggle("hit", checks[i].hit);
          el.textContent = (checks[i].hit ? "✓ " : "") + checks[i].word;
        });
      });

      container.querySelector("#sim-mic-btn")?.addEventListener("click", () => {
        micError = "";
        if (isListening) {
          if (recHandle) recHandle.stop();
          isListening = false;
          const spokenSec = speakStartedAt ? Math.max(5, (Date.now() - speakStartedAt) / 1000) : 10;
          touchActivity({ secondsSpoken: spokenSec, xpGain: 5 });
          render();
          return;
        }
        const prefix = transcript.trim();
        speakStartedAt = Date.now();
        isListening = true;
        recHandle = startListening({
          onResult: ({ combined }) => {
            transcript = [prefix, combined].filter(Boolean).join(" ");
            const area = container.querySelector("#sim-transcript");
            if (area) area.value = transcript;
          },
          onError: (msg) => {
            micError = msg;
            isListening = false;
            render();
          },
          onEnd: () => {
            isListening = false;
          },
        });
        render();
      });

      container.querySelector("#sim-rec-btn")?.addEventListener("click", async () => {
        micError = "";
        if (isRecordingAudio) {
          lastAudioUrl = await recorder.stop();
          isRecordingAudio = false;
          touchActivity({ secondsSpoken: 15, xpGain: 5 });
          render();
        } else {
          try {
            await recorder.start();
            isRecordingAudio = true;
            render();
          } catch (err) {
            micError = err.message || "Microfoon niet beschikbaar.";
            isRecordingAudio = false;
            render();
          }
        }
      });

      container.querySelector("#sim-clear-btn")?.addEventListener("click", () => {
        transcript = "";
        micError = "";
        render();
      });

      container.querySelector("#toggle-followup-btn")?.addEventListener("click", () => {
        showFollowUp = !showFollowUp;
        if (showFollowUp) speakText(sc.followUpNl);
        render();
      });

      container.querySelector("#mark-sim-done-btn")?.addEventListener("click", () => {
        const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 12;
        markSimulationDone(sc.id, Math.max(20, Math.round(words * 1.2)));
        ctx.showToast(`Top! "${sc.title}" voorbereid (+20 XP)`);
        render();
      });
    } else {
      container.querySelectorAll("[data-select-topic]").forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAllAudioAndMic();
          selectedTopicId = btn.dataset.selectTopic;
          roundIdx = 0;
          timeLeft = roundDurations[0];
          roundResults = [];
          fluencyTranscript = "";
          render();
        });
      });

      container.querySelectorAll("[data-set-round]").forEach((btn) => {
        btn.addEventListener("click", () => {
          stopAllAudioAndMic();
          roundIdx = Number(btn.dataset.setRound);
          timeLeft = roundDurations[roundIdx];
          fluencyTranscript = "";
          render();
        });
      });

      container.querySelector("#fluency-start-btn")?.addEventListener("click", () => {
        fluencyTranscript = "";
        timerRunning = true;
        if (isSpeechRecognitionSupported()) {
          fluencyListening = true;
          fluencyRecHandle = startListening({
            onResult: ({ combined }) => {
              fluencyTranscript = combined;
            },
            onError: () => {
              fluencyListening = false;
            },
          });
        }
        timerId = setInterval(() => {
          timeLeft -= 1;
          const timerEl = container.querySelector(".timer-display");
          if (timerEl) {
            timerEl.textContent = `${String(Math.max(0, timeLeft)).padStart(2, "0")}s`;
            timerEl.classList.toggle("urgent", timeLeft <= 10);
          }
          if (timeLeft <= 0) {
            finishFluencyRound();
          }
        }, 1000);
        render();
      });

      container.querySelector("#fluency-stop-btn")?.addEventListener("click", () => {
        finishFluencyRound();
      });

      container.querySelector("#fluency-reset-btn")?.addEventListener("click", () => {
        stopAllAudioAndMic();
        timeLeft = roundDurations[roundIdx];
        fluencyTranscript = "";
        render();
      });
    }
  }

  render();

  return () => {
    stopAllAudioAndMic();
    recorder.dispose();
  };
}
