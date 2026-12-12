import { CHAPTERS, LEARNING_PILLARS, SPRINT_PLAN } from "../data/curriculum.js";
import { CLASS_SCENARIOS } from "../data/speaking.js";
import {
  computeH3Readiness,
  getDueCards,
  getState,
  toggleSprintDay,
} from "../store.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderDashboardView(container, ctx) {
  const state = getState();
  const readiness = computeH3Readiness();
  const dueCount = getDueCards("ALL").length;
  const dueH3Count = getDueCards("H3").length;
  const minsToday = Math.round(state.speakingSecondsToday / 60);
  const h3TotalSims = CLASS_SCENARIOS.filter((s) => s.chapter === "H3").length;
  const h3DoneSims = CLASS_SCENARIOS.filter(
    (s) => s.chapter === "H3" && state.completedSimulations.includes(s.id)
  ).length;

  // Next uncompleted day in the 14-day sprint
  const nextDay =
    SPRINT_PLAN.find((d) => !state.completedDays.includes(d.day)) ||
    SPRINT_PLAN[SPRINT_PLAN.length - 1];

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - readiness / 100);

  let expandedDay = nextDay.day;

  function render() {
    const curState = getState();
    const curReadiness = computeH3Readiness();
    const curOffset = circumference * (1 - curReadiness / 100);

    container.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Klaar voor Hoofdstuk 3: In Nederland</h1>
            <p class="page-subtitle">
              Speciaal voor jouw voorbereiding op <em>Nederlands in Actie</em> (van A2 naar B1).
              Bekijk per onderwerp A2- & B1-teksten, oefen lesvragen vooraf en spreek elke dag 15 minuten hardop.
            </p>
          </div>
          <div class="row-wrap">
            <button class="btn btn-secondary" id="dash-quick-h3-read">
              📖 Leesteksten A2/B1
            </button>
            <button class="btn btn-accent" id="dash-quick-h3-sim">
              💬 H3 Lesvragen (A2 → B1)
            </button>
          </div>
        </div>

        <!-- Hero Readiness Card -->
        <section class="hero-card">
          <div class="stack-md">
            <div class="row-wrap">
              <span class="badge badge-h3">Volgend jaar: Hoofdstuk 3</span>
              <span class="badge badge-green">H1 & H2 afgerond • Herhaling actief</span>
            </div>
            <div>
              <h2 class="section-title" style="margin-bottom:6px">
                Vandaag: Dag ${nextDay.day} — ${escapeHtml(nextDay.title)}
              </h2>
              <p class="muted-text" style="margin:0">
                ${escapeHtml(nextDay.subtitle)} • ±${nextDay.durationMin} minuten
              </p>
            </div>
            <div class="row-wrap">
              ${nextDay.tasks
                .map(
                  (t, idx) => `
                  <button class="btn ${idx === 0 ? "btn-primary" : "btn-secondary"} btn-sm sprint-jump-btn"
                    data-view="${t.view}" data-filter="${t.filter}">
                    ${escapeHtml(t.btnText)} →
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="ring-wrap" title="Hoofdstuk 3 gereedheid">
            <svg class="ring-svg" width="132" height="132" viewBox="0 0 132 132">
              <circle cx="66" cy="66" r="${radius}" fill="none" stroke="#E8DFD2" stroke-width="11" />
              <circle cx="66" cy="66" r="${radius}" fill="none" stroke="#E05A2B" stroke-width="11"
                stroke-linecap="round"
                stroke-dasharray="${circumference.toFixed(1)}"
                stroke-dashoffset="${curOffset.toFixed(1)}" />
            </svg>
            <div class="ring-center">
              <div class="ring-pct">${curReadiness}%</div>
              <div class="ring-label">H3 Klaar</div>
            </div>
          </div>
        </section>

        <!-- Key Stats -->
        <section class="grid-4">
          <div class="stat-tile">
            <div class="stat-value">🔥 ${curState.streak.count}</div>
            <div class="stat-label">Dagen op rij geoefend</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">⏱️ ${minsToday} min</div>
            <div class="stat-label">Hardop gesproken vandaag</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">🗂️ ${dueCount} <span style="font-size:14px;font-weight:600;color:var(--accent)">(${dueH3Count} H3)</span></div>
            <div class="stat-label">SRS-kaarten voor vandaag</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">🎯 ${h3DoneSims}/${h3TotalSims}</div>
            <div class="stat-label">H3 lesvragen voorbereid</div>
          </div>
        </section>

        <!-- 14-Day Sprint Plan -->
        <section class="card stack-md">
          <div class="row-between">
            <div>
              <h2 class="section-title" style="margin-bottom:2px">14-Daags Voorbereidingsplan (15–20 min/dag)</h2>
              <p class="muted-text" style="margin:0">
                Dag 1–4: Klas-survival + snelle herhaling H1 & H2. Dag 5–13: Volle focus op Hoofdstuk 3. Dag 14: H4 vooruitblik.
              </p>
            </div>
            <span class="badge badge-blue">${curState.completedDays.length} / ${SPRINT_PLAN.length} dagen klaar</span>
          </div>

          <div class="stack-sm">
            ${SPRINT_PLAN.map((day) => {
              const isDone = curState.completedDays.includes(day.day);
              const isToday = day.day === nextDay.day && !isDone;
              const isOpen = expandedDay === day.day;
              const ch = CHAPTERS[day.chapter];
              return `
                <div class="sprint-day-card ${isToday ? "is-today" : ""} ${isDone ? "is-done" : ""}">
                  <button class="sprint-day-head" type="button" data-toggle-day="${day.day}">
                    <div class="row-wrap" style="gap:12px">
                      <span class="sprint-day-num">${isDone ? "✓" : day.day}</span>
                      <div>
                        <div style="font-weight:700;color:var(--ink);font-size:14.5px">
                          Dag ${day.day}: ${escapeHtml(day.title)}
                        </div>
                        <div class="muted-text" style="font-size:12.5px">
                          ${escapeHtml(day.subtitle)} • ${day.durationMin} min
                        </div>
                      </div>
                    </div>
                    <div class="row-wrap">
                      <span class="badge ${ch ? ch.badgeClass : "badge-neutral"}">${day.chapter}</span>
                      <span style="color:var(--muted);font-size:13px">${isOpen ? "▲" : "▼"}</span>
                    </div>
                  </button>
                  ${
                    isOpen
                      ? `
                    <div class="sprint-day-body">
                      ${day.tasks
                        .map(
                          (task) => `
                        <div class="sprint-task-row">
                          <span style="font-size:13.5px">${escapeHtml(task.label)}</span>
                          <button type="button" class="btn btn-secondary btn-sm sprint-jump-btn"
                            data-view="${task.view}" data-filter="${task.filter}">
                            ${escapeHtml(task.btnText)}
                          </button>
                        </div>`
                        )
                        .join("")}
                      <div class="row-between" style="padding-top:12px">
                        <span class="muted-text" style="font-size:12.5px">
                          Tip: spreek elk antwoord hardop uit — ook als niemand luistert!
                        </span>
                        <button type="button" class="btn btn-sm ${isDone ? "btn-secondary" : "btn-success"}"
                          data-complete-day="${day.day}">
                          ${isDone ? "Markeer als open" : "✓ Dag afronden"}
                        </button>
                      </div>
                    </div>`
                      : ""
                  }
                </div>
              `;
            }).join("")}
          </div>
        </section>

        <!-- Why this works (Science of fast B1 speaking) -->
        <section class="stack-md">
          <div>
            <h2 class="section-title" style="margin-bottom:4px">Waarom deze 4 technieken je sneller laten praten</h2>
            <p class="muted-text" style="margin:0">
              In een kleine groep van 4 praten snellere cursisten vaak als eerste. Deze methode pakt dat direct aan:
            </p>
          </div>
          <div class="grid-2">
            ${LEARNING_PILLARS.map(
              (p) => `
              <div class="card">
                <div class="row-between" style="margin-bottom:8px">
                  <strong style="color:var(--ink);font-size:15.5px">${escapeHtml(p.title)}</strong>
                  <span class="badge badge-neutral">${escapeHtml(p.tag)}</span>
                </div>
                <p class="muted-text" style="margin:0">${escapeHtml(p.description)}</p>
              </div>`
            ).join("")}
          </div>
        </section>
      </div>
    `;

    container.querySelector("#dash-quick-h3-read")?.addEventListener("click", () => {
      ctx.navigate("reading", { filter: "H3" });
    });

    container.querySelector("#dash-quick-h3-sim")?.addEventListener("click", () => {
      ctx.navigate("simulator", { filter: "H3" });
    });

    container.querySelectorAll(".sprint-jump-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctx.navigate(btn.dataset.view, { filter: btn.dataset.filter });
      });
    });

    container.querySelectorAll("[data-toggle-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = Number(btn.dataset.toggleDay);
        expandedDay = expandedDay === d ? null : d;
        render();
      });
    });

    container.querySelectorAll("[data-complete-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = Number(btn.dataset.completeDay);
        toggleSprintDay(d);
        ctx.showToast(`Dag ${d} bijgewerkt!`);
        render();
      });
    });
  }

  render();
}
