/*
 * Renfo Tennis : interface.
 * Rendu en chaînes HTML + délégation d'événements (data-action).
 */

const state = {
  view: "home", // home | preview | session | history | entry | progress | settings
  previewId: null,
  entryId: null,
  progressEx: null,
  active: Store.load(KEYS.active, null),
  settings: Object.assign({ sound: true, wakeLock: true }, Store.load(KEYS.settings, {})),
  videos: Store.load(KEYS.videos, {}),
  menuOpen: false,
  editVideo: false,
  workTimer: null,
  restNotified: false,
  lastTickSec: null
};

if (state.active) state.view = "session";

const $app = document.getElementById("app");

function saveActive() {
  Store.save(KEYS.active, state.active);
}

function saveSettings() {
  Store.save(KEYS.settings, state.settings);
}

/* =========================================================
   Son, écran allumé
   ========================================================= */

let audioCtx = null;
function unlockAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) { /* pas de son */ }
}
["touchend", "click"].forEach((ev) => document.addEventListener(ev, unlockAudio, { passive: true }));

function beep(freq, dur, when, vol) {
  if (!state.settings.sound || !audioCtx) return;
  const t = audioCtx.currentTime + (when || 0);
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function beepTick() { beep(660, 0.08, 0, 0.3); }
function beepEnd() {
  beep(988, 0.16, 0);
  beep(988, 0.16, 0.22);
  beep(1319, 0.4, 0.44);
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}

let wakeLock = null;
async function requestWakeLock() {
  if (!state.settings.wakeLock || !state.active || !("wakeLock" in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = null; });
  } catch (e) { wakeLock = null; }
}
function releaseWakeLock() {
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

/* =========================================================
   Helpers d'affichage
   ========================================================= */

function searchUrl(query) {
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
}

/** Lien perso s'il existe, sinon la vidéo par défaut, sinon une recherche YouTube. */
function videoUrl(id, query, ref) {
  return state.videos[id] || ref || searchUrl(query || id);
}

function zoneTag(zone) {
  if (!zone) return "";
  return `<span class="tag zone-${zone}">${esc(ZONES[zone] || zone)}</span>`;
}

function typeBadge(s) {
  return `<span class="badge type-${s.type}">${esc(s.id)}</span>`;
}

function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

function tabbar() {
  const tabs = [
    ["home", "Accueil", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
    ["history", "Historique", "M12 7v5l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9z"],
    ["progress", "Progrès", "M3 20h18M6 16l4-5 4 3 5-7"],
    ["settings", "Réglages", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"]
  ];
  const current = state.view === "entry" ? "history" : state.view === "preview" ? "home" : state.view;
  return `<nav class="tabbar">${tabs.map(([v, label, d]) => `
    <button class="tab ${current === v ? "on" : ""}" data-action="nav" data-view="${v}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${label}</span>
    </button>`).join("")}</nav>`;
}

function stepper(e, s, f, value, step, opts) {
  opts = opts || {};
  const mode = opts.decimal ? "decimal" : "numeric";
  return `<div class="stepper ${opts.cls || ""}">
    <button class="step" data-action="step" data-e="${e}" data-s="${s}" data-f="${f}" data-d="${-step}" aria-label="moins">−</button>
    <input class="num" type="text" inputmode="${mode}" data-e="${e}" data-s="${s}" data-f="${f}" value="${esc(fmtNum(value))}" placeholder="${esc(opts.placeholder || "–")}" autocomplete="off">
    <button class="step" data-action="step" data-e="${e}" data-s="${s}" data-f="${f}" data-d="${step}" aria-label="plus">+</button>
  </div>`;
}

function phaseLabel(a) {
  if (a.phase === "warmup") return "Échauffement";
  if (a.phase === "cooldown") return "Retour au calme";
  if (a.phase === "summary") return "Bilan";
  return "Exercice " + (a.exIndex + 1) + "/" + a.exercises.length;
}

function prescLine(p) {
  const parts = [p.sets + " séries × " + repsLabel(p), "Repos " + fmtRest(p.rest_s)];
  if (p.intensity) parts.push(esc(p.intensity));
  return parts.join(" · ");
}

/* =========================================================
   Vues principales
   ========================================================= */

function viewHome() {
  const h = getHistory();
  const nextId = nextSessionId(h);
  const s = getSession(nextId);
  const sched = PROGRAM.schedule.find((x) => x.session === nextId);
  const last = h[h.length - 1];
  let html = `<header class="page-head">
      <div class="eyebrow">${esc(fmtDate(Date.now(), { weekday: "long", day: "numeric", month: "long" }))}</div>
      <h1>Renfo Tennis</h1>
    </header>`;

  if (state.active) {
    const a = state.active;
    const as = getSession(a.sessionId);
    html += `<div class="card resume">
        <div>
          <div class="eyebrow accent">Séance en cours</div>
          <div class="title">${esc(a.sessionId)} · ${esc(as ? as.title : "")}</div>
          <div class="muted small">${esc(phaseLabel(a))} · commencée à ${new Date(a.startedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
        </div>
        <button class="btn primary" data-action="resume">Reprendre</button>
      </div>`;
  }

  // Séance du jour
  const byZone = {};
  s.exercises.forEach((p) => {
    const ex = getEx(p.id);
    (byZone[ex.zone] = byZone[ex.zone] || []).push(ex.name);
  });
  html += `<div class="card hero">
      <div class="eyebrow">Séance du jour</div>
      <div class="hero-title">${typeBadge(s)} ${esc(s.title)}</div>
      <div class="muted">Semaine ${sched.week} · jour ${sched.day} · ~${s.estimated_minutes} min · ${s.exercises.length} exercices</div>
      <ul class="zones">${Object.keys(ZONES).filter((z) => byZone[z]).map((z) => `<li>${zoneTag(z)}<span>${esc(byZone[z].join(", "))}</span></li>`).join("")}</ul>
      <div class="row">
        <button class="btn ghost" data-action="preview" data-id="${s.id}">Détails</button>
        <button class="btn primary grow" data-action="start" data-id="${s.id}">Démarrer la séance</button>
      </div>
    </div>`;

  if (last && last.endedAt) {
    const hours = (Date.now() - last.endedAt) / 3600000;
    if (hours < PROGRAM.rules.min_hours_between_sessions) {
      html += `<div class="card note warn">⚠️ Ta dernière séance (${esc(last.sessionId)}) date de ${Math.max(1, Math.round(hours))} h. Le programme recommande au moins 48 h entre deux séances.</div>`;
    }
  }
  if (h.length < 8) {
    html += `<div class="card note">🎓 <b>Phase d'apprentissage</b> (3-4 premières semaines) : charges modérées, garde 3-4 reps en réserve (RIR 3-4) pour apprendre les mouvements.</div>`;
  }

  html += `<h2 class="section">Choisir une autre séance</h2>
    <div class="chips">${PROGRAM.sessions.map((x) => `<button class="chip ${x.id === nextId ? "on" : ""}" data-action="preview" data-id="${x.id}">${typeBadge(x)} ${esc(x.title)}</button>`).join("")}</div>`;

  if (h.length) {
    html += `<h2 class="section">Dernières séances</h2>` + h.slice(-3).reverse().map(entryCard).join("");
  }
  return html + tabbar();
}

function entryCard(entry) {
  const s = getSession(entry.sessionId);
  const v = sessionVolume(entry);
  const dur = entry.endedAt ? fmtDuration(entry.endedAt - entry.startedAt) : "";
  return `<button class="card entry" data-action="entry" data-id="${entry.id}">
      <div class="entry-main">
        <div class="title">${s ? typeBadge(s) : esc(entry.sessionId)} ${esc(s ? s.title : "")}</div>
        <div class="muted small">${esc(fmtDate(entry.startedAt, { weekday: "short", day: "numeric", month: "short" }))} · ${dur} · ${v.sets} séries${v.volume ? " · " + v.volume.toLocaleString("fr-FR") + " kg" : ""}</div>
      </div>
      <span class="chev">›</span>
    </button>`;
}

function viewPreview() {
  const s = getSession(state.previewId);
  const h = getHistory();
  const wu = PROGRAM.warmups[s.warmup];
  let html = `<header class="page-head with-back">
      <button class="back" data-action="nav" data-view="home">‹ Accueil</button>
      <h1>${typeBadge(s)} ${esc(s.title)}</h1>
      <div class="muted">~${s.estimated_minutes} min · échauffement ${wu.minutes} min · retour au calme ${PROGRAM.cooldown.minutes} min</div>
    </header>
    <div class="list">`;
  s.exercises.forEach((p, i) => {
    const ex = getEx(p.id);
    const last = lastPerf(p.id, h);
    html += `<div class="card ex-line">
        <div class="ex-num">${i + 1}</div>
        <div class="grow">
          <div class="title">${esc(ex.name)} ${zoneTag(ex.zone)}</div>
          <div class="muted small">${prescLine(p)}</div>
          ${last ? `<div class="small last-line">Dernière fois : ${esc(setsSummary(ex, last.sets, last.unit || p.unit))}</div>` : ""}
        </div>
      </div>`;
  });
  html += `</div>
    <div class="action-bar"><button class="btn primary xl" data-action="start" data-id="${s.id}">Démarrer ${esc(s.id)}</button></div>`;
  return html;
}

function viewHistory() {
  const h = getHistory().slice().reverse();
  let html = `<header class="page-head"><h1>Historique</h1><div class="muted">${h.length} séance${h.length > 1 ? "s" : ""} enregistrée${h.length > 1 ? "s" : ""}</div></header>`;
  if (!h.length) html += `<div class="empty">Aucune séance pour l'instant.<br>Termine ta première séance pour la voir ici.</div>`;
  else {
    let month = "";
    h.forEach((e) => {
      const m = fmtDate(e.startedAt, { month: "long", year: "numeric" });
      if (m !== month) { month = m; html += `<h2 class="section">${esc(m)}</h2>`; }
      html += entryCard(e);
    });
  }
  return html + tabbar();
}

function viewEntry() {
  const entry = getHistory().find((e) => e.id === state.entryId);
  if (!entry) { state.view = "history"; return viewHistory(); }
  const s = getSession(entry.sessionId);
  const v = sessionVolume(entry);
  let html = `<header class="page-head with-back">
      <button class="back" data-action="nav" data-view="history">‹ Historique</button>
      <h1>${s ? typeBadge(s) : ""} ${esc(s ? s.title : entry.sessionId)}</h1>
      <div class="muted">${esc(fmtDate(entry.startedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</div>
    </header>
    <div class="stats">
      <div><b>${entry.endedAt ? fmtDuration(entry.endedAt - entry.startedAt) : "–"}</b><span>durée</span></div>
      <div><b>${v.sets}</b><span>séries</span></div>
      <div><b>${v.volume.toLocaleString("fr-FR")}</b><span>kg soulevés</span></div>
    </div>`;
  entry.exercises.forEach((e) => {
    const ex = getEx(e.id);
    html += `<div class="card">
        <div class="title">${esc(ex.name)} ${feelingIcon(e.feeling)}</div>
        <div class="small">${esc(setsSummary(ex, e.sets, e.unit))}</div>
        ${e.note ? `<div class="muted small note-text">« ${esc(e.note)} »</div>` : ""}
      </div>`;
  });
  if (entry.note) html += `<div class="card note">📝 ${esc(entry.note)}</div>`;
  html += `<button class="btn danger-ghost block" data-action="entry-delete" data-id="${entry.id}">Supprimer cette séance</button>`;
  return html + tabbar();
}

function feelingIcon(f) {
  return f === "facile" ? `<span class="feel">😌</span>` : f === "ok" ? `<span class="feel">💪</span>` : f === "dur" ? `<span class="feel">🥵</span>` : "";
}

function viewProgress() {
  const h = getHistory();
  // Les exercices retirés du programme n'apparaissent que s'il reste des données
  const ids = Object.keys(PROGRAM.catalog).filter((id) => !PROGRAM.catalog[id].retired || exerciseSeries(id, h).length);
  const withData = ids.filter((id) => exerciseSeries(id, h).length).sort((a, b) => getEx(a).name.localeCompare(getEx(b).name));
  const without = ids.filter((id) => withData.indexOf(id) < 0).sort((a, b) => getEx(a).name.localeCompare(getEx(b).name));
  if (!state.progressEx || !PROGRAM.catalog[state.progressEx]) {
    state.progressEx = withData.indexOf("TRAPBAR_DL") >= 0 || !withData.length ? "TRAPBAR_DL" : withData[0];
  }
  const id = state.progressEx;
  const ex = getEx(id);
  const pts = exerciseSeries(id, h);

  let html = `<header class="page-head"><h1>Progrès</h1></header>
    <label class="select-wrap">
      <select data-change="progress-ex">
        ${withData.length ? `<optgroup label="Avec des données">${withData.map((x) => `<option value="${x}" ${x === id ? "selected" : ""}>${esc(getEx(x).name)}</option>`).join("")}</optgroup>` : ""}
        <optgroup label="Pas encore fait">${without.map((x) => `<option value="${x}" ${x === id ? "selected" : ""}>${esc(getEx(x).name)}</option>`).join("")}</optgroup>
      </select>
    </label>`;

  if (!pts.length) {
    html += `<div class="empty">Pas encore de données pour cet exercice.</div>`;
    return html + tabbar();
  }
  const usesKg = pts[0].usesKg;
  const lower = usesKg && ex.metric && ex.metric.lowerIsBetter;
  const unitLabel = usesKg ? ex.metric.unit : (pts[0].sets && isSecondsEntry(id, h) ? "s" : "reps");
  const best = pts.reduce((b, p) => (lower ? (p.value < b.value ? p : b) : (p.value > b.value ? p : b)), pts[0]);
  const first = pts[0];
  const lastP = pts[pts.length - 1];
  const diff = round2(lastP.value - first.value);

  html += `<div class="stats">
      <div><b>${fmtNum(best.value)} <small>${unitLabel}</small></b><span>record (${esc(fmtDate(best.date))})</span></div>
      <div><b>${diff > 0 ? "+" : ""}${fmtNum(diff)} <small>${unitLabel}</small></b><span>depuis le début</span></div>
      <div><b>${pts.length}</b><span>séance${pts.length > 1 ? "s" : ""}</span></div>
    </div>
    <div class="card chart-card">
      <div class="muted small">${usesKg ? (lower ? "Meilleur " + ex.metric.label.toLowerCase() + " (plus bas = mieux)" : ex.metric.label + " max par séance") : "Meilleure série par séance"}</div>
      ${chartSvg(pts, unitLabel)}
    </div>
    <h2 class="section">Détail</h2>`;
  pts.slice().reverse().forEach((p) => {
    html += `<div class="card hist-line"><span class="muted small">${esc(fmtDate(p.date, { day: "numeric", month: "short", year: "2-digit" }))} · ${esc(p.sessionId)}</span><span class="small">${esc(setsSummary(ex, p.sets, unitOf(id, h, p.date)))}</span></div>`;
  });
  return html + tabbar();
}

function unitOf(exId, h, date) {
  const entry = h.find((x) => x.startedAt === date);
  const e = entry && entry.exercises.find((x) => x.id === exId);
  return e ? e.unit : "reps";
}
function isSecondsEntry(exId, h) {
  for (let i = h.length - 1; i >= 0; i--) {
    const e = h[i].exercises.find((x) => x.id === exId);
    if (e) return !!(UNITS[e.unit] && UNITS[e.unit].seconds);
  }
  return false;
}

function chartSvg(pts, unit) {
  const W = 340, H = 190, pl = 40, pr = 14, pt = 14, pb = 30;
  const vals = pts.map((p) => p.value);
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.15;
  min -= pad; max += pad;
  const x = (i) => pts.length === 1 ? (pl + (W - pl - pr) / 2) : pl + (i * (W - pl - pr)) / (pts.length - 1);
  const y = (v) => pt + (H - pt - pb) * (1 - (v - min) / (max - min));
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const ticks = [max - pad, (max + min) / 2, min + pad];
  const labelIdx = pts.length <= 4 ? pts.map((_, i) => i) : [0, Math.floor((pts.length - 1) / 2), pts.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graphique de progression">
      ${ticks.map((t) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text class="axis" x="${pl - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${fmtNum(Math.round(t * 10) / 10)}</text>`).join("")}
      <polyline class="line" points="${line}"/>
      ${pts.map((p, i) => `<circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="4"/>`).join("")}
      ${labelIdx.map((i) => `<text class="axis" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(fmtDate(pts[i].date, { day: "numeric", month: "numeric" }))}</text>`).join("")}
      <text class="axis" x="4" y="${pt}" text-anchor="start">${esc(unit)}</text>
    </svg>`;
}

function viewSettings() {
  const nVideos = Object.keys(state.videos).length;
  const h = getHistory();
  return `<header class="page-head"><h1>Réglages</h1></header>
    <div class="card settings">
      <label class="toggle"><span><b>Bip de fin de repos</b><small>3 bips à la fin + décompte 3-2-1</small></span>
        <input type="checkbox" data-setting="sound" ${state.settings.sound ? "checked" : ""}><i></i></label>
      <button class="btn ghost small" data-action="test-sound">Tester le son</button>
      <label class="toggle"><span><b>Garder l'écran allumé</b><small>Pendant une séance</small></span>
        <input type="checkbox" data-setting="wakeLock" ${state.settings.wakeLock ? "checked" : ""}><i></i></label>
    </div>

    <h2 class="section">Sauvegarde</h2>
    <div class="card">
      <p class="small muted">Tes données (${h.length} séance${h.length > 1 ? "s" : ""}) sont stockées uniquement sur ce téléphone. Exporte une sauvegarde de temps en temps (dans Fichiers ou iCloud Drive).</p>
      <div class="row">
        <button class="btn ghost grow" data-action="export">Exporter</button>
        <button class="btn ghost grow" data-action="import">Importer</button>
      </div>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
    </div>

    <h2 class="section">Vidéos</h2>
    <div class="card">
      <p class="small muted">Par défaut, « Voir la vidéo » ouvre une vidéo de démonstration choisie pour chaque exercice. Sur l'écran d'un exercice, touche ✎ pour la remplacer par ton propre lien ou chercher d'autres vidéos.</p>
      <p class="small">${nVideos} lien${nVideos > 1 ? "s" : ""} perso enregistré${nVideos > 1 ? "s" : ""}.</p>
      ${nVideos ? `<button class="btn ghost small" data-action="videos-reset">Effacer les liens perso</button>` : ""}
    </div>

    <h2 class="section">Zone sensible</h2>
    <div class="card">
      <button class="btn danger-ghost block" data-action="reset-all">Effacer tout l'historique</button>
    </div>
    <p class="muted small center">Programme : ${esc(PROGRAM.program)} · cycle de ${PROGRAM.cycle_weeks} semaines</p>
    ${tabbar()}`;
}

/* =========================================================
   Séance en cours
   ========================================================= */

function startSession(id) {
  const s = getSession(id);
  const h = getHistory();
  const exercises = s.exercises.map((p) => {
    const plan = planFor(p, h);
    return {
      id: p.id,
      unit: p.unit,
      presc: p,
      hint: plan.message,
      hintKind: plan.kind,
      note: "",
      feeling: null,
      sets: plan.reps.map((r) => ({ kg: plan.kg, reps: r, target: r, done: false }))
    };
  });
  state.active = {
    uid: uid(),
    sessionId: id,
    startedAt: Date.now(),
    phase: "warmup",
    exIndex: 0,
    exercises,
    warmupDone: {},
    cooldownDone: {},
    rest: null,
    note: ""
  };
  state.view = "session";
  state.menuOpen = false;
  saveActive();
  requestWakeLock();
  render(true);
}

function viewSession() {
  const a = state.active;
  if (!a) { state.view = "home"; return viewHome(); }
  const s = getSession(a.sessionId);
  const totalSets = a.exercises.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = a.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  let body = "";
  if (a.phase === "warmup") body = phaseWarmup(a, s);
  else if (a.phase === "cooldown") body = phaseCooldown(a);
  else if (a.phase === "summary") body = phaseSummary(a, s);
  else body = phaseExercise(a, s);

  const elapsed = (a.endedAt || Date.now()) - a.startedAt;
  return `<div class="session">
      <div class="topbar">
        <button class="icon-btn" data-action="menu-open" aria-label="Menu">☰</button>
        <div class="topbar-mid"><div class="small muted">${esc(s.id)} · ${esc(s.title)}</div><div class="topbar-title">${esc(phaseLabel(a))}</div></div>
        <div class="elapsed" id="elapsed">${fmtClock(elapsed / 1000)}</div>
      </div>
      <div class="progress"><i style="width:${totalSets ? (100 * doneSets) / totalSets : 0}%"></i></div>
      ${workTimerBanner()}
      ${body}
    </div>
    ${a.rest ? restOverlay(a) : ""}
    ${state.menuOpen ? menuSheet(a, s) : ""}`;
}

function workTimerBanner() {
  const w = state.workTimer;
  if (!w) return "";
  const rem = Math.max(0, (w.endsAt - Date.now()) / 1000);
  return `<div class="work-timer ${rem <= 0 ? "finished" : ""}" id="work-timer">
      <span>⏱ ${esc(w.label)}</span><b id="work-time">${rem <= 0 ? "Terminé !" : fmtClock(Math.ceil(rem))}</b>
      <button class="btn small ghost" data-action="work-timer-stop">${rem <= 0 ? "OK" : "Stop"}</button>
    </div>`;
}

function phaseWarmup(a, s) {
  const wu = PROGRAM.warmups[s.warmup];
  const first = getEx(a.exercises[0].id);
  return `<div class="phase">
      <h1>Échauffement <span class="muted">${wu.minutes} min</span></h1>
      <div class="list">${wu.items.map((it) => `
        <div class="card check-item ${a.warmupDone[it.id] ? "checked" : ""}">
          <button class="check" data-action="warmup-toggle" data-id="${it.id}" aria-label="Fait">${a.warmupDone[it.id] ? "✓" : ""}</button>
          <div class="grow" data-action="warmup-toggle" data-id="${it.id}">
            <div class="title">${esc(it.name)}</div>
            <div class="small"><b>${esc(it.volume)}</b> · <span class="muted">${esc(it.id === "WU_RAMP" ? "Sur : " + first.name + ". " + it.cue : it.cue)}</span></div>
          </div>
          ${it.video ? `<a class="icon-btn small" href="${esc(videoUrl(it.id, it.video))}" target="_blank" rel="noopener" aria-label="Vidéo">▶</a>` : ""}
        </div>`).join("")}
      </div>
      <div class="action-bar"><button class="btn primary xl" data-action="to-exercises">Premier exercice →</button></div>
    </div>`;
}

function phaseExercise(a, s) {
  const i = a.exIndex;
  const e = a.exercises[i];
  const p = e.presc;
  const ex = getEx(e.id);
  const unit = UNITS[e.unit] || UNITS.reps;
  const cur = e.sets.findIndex((x) => !x.done);
  const last = lastPerf(e.id);
  const repStep = unit.seconds ? 5 : 1;
  const m = ex.metric;
  const isLastEx = i === a.exercises.length - 1;

  let tools = "";
  if (unit.seconds) {
    const t = cur >= 0 ? e.sets[cur].reps || p.reps_max : p.reps_max;
    tools += `<button class="btn ghost" data-action="work-timer" data-sec="${t}" data-label="Série ${cur >= 0 ? cur + 1 : ""} : ${t} s">⏱ Chrono ${t} s</button>`;
  }
  if (p.intra_rest_s) {
    tools += `<button class="btn ghost" data-action="work-timer" data-sec="${p.intra_rest_s}" data-label="Pause deadlift → sauts">⏱ Pause ${p.intra_rest_s} s</button>`;
  }

  const editVideo = state.editVideo ? `<div class="video-edit">
        <input type="url" id="video-input" placeholder="Colle un lien (YouTube, Instagram…)" value="${esc(state.videos[e.id] || "")}">
        <div class="row">
          <button class="btn primary small grow" data-action="video-save" data-id="${e.id}">Enregistrer</button>
          ${state.videos[e.id] ? `<button class="btn ghost small" data-action="video-reset" data-id="${e.id}">Vidéo par défaut</button>` : ""}
          <button class="btn ghost small" data-action="video-cancel">Annuler</button>
        </div>
        <a class="small accent-text" href="${esc(searchUrl(ex.video || ex.name))}" target="_blank" rel="noopener">Chercher d'autres vidéos sur YouTube ›</a>
      </div>` : "";

  return `<div class="phase exercise">
      <div class="ex-head">
        ${zoneTag(ex.zone)}
        <h1>${esc(ex.name)}</h1>
        <div class="presc">${prescLine(p)}</div>
        ${p.note ? `<div class="small accent-text">${esc(p.note)}</div>` : ""}
      </div>

      <div class="row video-row">
        <a class="btn video grow" href="${esc(videoUrl(e.id, ex.video, ex.ref))}" target="_blank" rel="noopener">▶ Voir la vidéo${state.videos[e.id] ? " (mon lien)" : ""}</a>
        <button class="icon-btn" data-action="video-edit" aria-label="Modifier le lien vidéo">✎</button>
      </div>
      ${editVideo}

      <details class="card cue">
        <summary>💡 ${esc(ex.cue)}</summary>
        ${ex.execution ? `<p class="small">${esc(ex.execution)}</p>` : ""}
        <p class="small muted">Matériel : ${esc(ex.equipment)}</p>
      </details>

      <div class="card last ${e.hintKind === "up" ? "up" : ""}">
        ${last ? `<div class="small"><span class="muted">Dernière fois (${esc(fmtDate(last.date))}) :</span> <b>${esc(setsSummary(ex, last.sets, last.unit || e.unit))}</b> ${feelingIcon(last.feeling)}</div>` : ""}
        ${last && last.note ? `<div class="small muted note-text">« ${esc(last.note)} »</div>` : ""}
        <div class="small hint">${e.hintKind === "up" ? "📈 " : "👉 "}${esc(e.hint)}</div>
      </div>

      <div class="sets">
        <div class="set-head ${m ? "" : "no-metric"}">
          <span>Série</span>
          ${m ? `<span>${esc(m.label)} (${esc(m.unit)})</span>` : ""}
          <span>${esc(unit.field)}</span>
        </div>
        ${e.sets.map((set, si) => `
          <div class="set-row ${set.done ? "done" : ""} ${si === cur ? "current" : ""} ${m ? "" : "no-metric"}">
            <button class="set-num" data-action="toggle-set" data-s="${si}" aria-label="Série ${si + 1}">${set.done ? "✓" : si + 1}</button>
            ${m ? stepper(i, si, "kg", set.kg, m.step, { decimal: true }) : ""}
            ${stepper(i, si, "reps", set.reps, repStep)}
          </div>`).join("")}
        <div class="row set-tools">
          <button class="btn ghost small" data-action="add-set">+ Série</button>
          ${e.sets.length > 1 ? `<button class="btn ghost small" data-action="remove-set">− Série</button>` : ""}
        </div>
      </div>

      ${tools ? `<div class="row tools">${tools}</div>` : ""}

      <div class="row ex-nav">
        <button class="btn ghost small" data-action="ex-prev" ${i === 0 ? "disabled" : ""}>‹ Précédent</button>
        <button class="btn ghost small" data-action="ex-next">${isLastEx ? "Retour au calme ›" : "Passer ›"}</button>
      </div>

      <div class="action-bar">
        ${cur >= 0
          ? `<button class="btn primary xl" data-action="validate-set">Valider la série ${cur + 1}/${e.sets.length}</button>`
          : `<button class="btn primary xl" data-action="ex-next">${isLastEx ? "Retour au calme →" : "Exercice suivant →"}</button>`}
      </div>
    </div>`;
}

function restOverlay(a) {
  const r = a.rest;
  const e = a.exercises[r.exIndex];
  const ex = getEx(e.id);
  const unit = UNITS[e.unit] || UNITS.reps;
  const m = ex.metric;
  const rem = Math.max(0, (r.endsAt - Date.now()) / 1000);
  const C = 326.73;
  const ratio = r.duration ? Math.min(1, rem / r.duration) : 0;
  const doneSet = e.sets[r.setIndex];
  const repStep = unit.seconds ? 5 : 1;
  const nextIdx = e.sets.findIndex((x) => !x.done);

  let next = "";
  let btn = "";
  if (!r.last && nextIdx >= 0) {
    const ns = e.sets[nextIdx];
    next = `<div class="card">
        <div class="card-title">Série suivante (${nextIdx + 1}/${e.sets.length})</div>
        <div class="set-row inline ${m ? "" : "no-metric"}">
          <span class="set-num ghost">${nextIdx + 1}</span>
          ${m ? stepper(r.exIndex, nextIdx, "kg", ns.kg, m.step, { decimal: true }) : ""}
          ${stepper(r.exIndex, nextIdx, "reps", ns.reps, repStep)}
        </div>
      </div>`;
    btn = `Série ${nextIdx + 1} →`;
  } else {
    const nextEx = a.exercises[r.exIndex + 1];
    next = `<div class="card">
        <div class="card-title">Ressenti sur l'exercice</div>
        <div class="feelings">
          ${[["facile", "😌 Facile"], ["ok", "💪 Correct"], ["dur", "🥵 Dur"]].map(([v, l]) => `<button class="chip ${e.feeling === v ? "on" : ""}" data-action="feeling" data-v="${v}">${l}</button>`).join("")}
        </div>
        <p class="small muted">« Dur » = pas de hausse de charge proposée la prochaine fois.</p>
        <textarea data-note="ex" data-e="${r.exIndex}" rows="2" placeholder="Note (réglage machine, douleur, sensation…)">${esc(e.note)}</textarea>
      </div>`;
    if (nextEx) {
      const nx = getEx(nextEx.id);
      const kg = nextEx.sets[0] && nextEx.sets[0].kg;
      next += `<div class="card up-next">
          <div class="eyebrow">Ensuite</div>
          <div class="title">${esc(nx.name)}</div>
          <div class="small muted">${prescLine(nextEx.presc)}</div>
          ${kg !== null && kg !== undefined && nx.metric ? `<div class="small">Prévu : <b>${fmtNum(kg)} ${esc(nx.metric.unit)}</b></div>` : ""}
          <div class="small muted">Matériel : ${esc(nx.equipment)}</div>
        </div>`;
      btn = "Exercice suivant →";
    } else {
      next += `<div class="card up-next"><div class="eyebrow">Ensuite</div><div class="title">Retour au calme (${PROGRAM.cooldown.minutes} min)</div></div>`;
      btn = "Retour au calme →";
    }
  }

  return `<div class="overlay rest ${rem <= 0 ? "finished" : ""}" id="rest">
      <div class="rest-inner">
        <div class="rest-head">${r.last ? "Exercice terminé 💪" : `Série ${r.setIndex + 1} validée ✓`}</div>
        <div class="ring-wrap">
          <svg viewBox="0 0 120 120" class="ring">
            <circle class="ring-bg" cx="60" cy="60" r="52"/>
            <circle class="ring-fg" id="ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - ratio)).toFixed(1)}"/>
          </svg>
          <div class="ring-center">
            <div id="rest-time">${rem <= 0 ? "GO" : fmtClock(Math.ceil(rem))}</div>
            <div class="small muted" id="rest-label">${rem <= 0 ? "C'est reparti !" : "Récupération"}</div>
          </div>
        </div>
        <div class="row rest-ctrl">
          <button class="btn ghost" data-action="rest-add" data-d="-15">−15 s</button>
          <button class="btn ghost" data-action="rest-add" data-d="15">+15 s</button>
        </div>

        <div class="card">
          <div class="card-title">Ta série ${r.setIndex + 1} : corrige si besoin</div>
          <div class="set-row inline ${m ? "" : "no-metric"}">
            <span class="set-num ok">✓</span>
            ${m ? stepper(r.exIndex, r.setIndex, "kg", doneSet.kg, m.step, { decimal: true }) : ""}
            ${stepper(r.exIndex, r.setIndex, "reps", doneSet.reps, repStep)}
          </div>
          <div class="set-legend small muted ${m ? "" : "no-metric"}">${m ? `<span>${esc(m.label)} (${esc(m.unit)})</span>` : ""}<span>${esc(unit.field)}</span></div>
        </div>

        ${next}
      </div>
      <div class="action-bar"><button class="btn primary xl" data-action="rest-skip">${btn}</button></div>
    </div>`;
}

function phaseCooldown(a) {
  const cd = PROGRAM.cooldown;
  return `<div class="phase">
      <h1>Retour au calme <span class="muted">${cd.minutes} min</span></h1>
      <div class="list">${cd.items.map((it) => {
        const u = UNITS[it.unit] || UNITS.seconds;
        return `<div class="card check-item ${a.cooldownDone[it.id] ? "checked" : ""}">
          <button class="check" data-action="cooldown-toggle" data-id="${it.id}" aria-label="Fait">${a.cooldownDone[it.id] ? "✓" : ""}</button>
          <div class="grow" data-action="cooldown-toggle" data-id="${it.id}">
            <div class="title">${esc(it.name)}</div>
            <div class="small"><b>${it.sets} × ${it.duration_s} ${esc(u.short)}</b> · <span class="muted">${esc(it.cue)}</span></div>
          </div>
          <div class="col-btns">
            <button class="icon-btn small" data-action="work-timer" data-sec="${it.duration_s}" data-label="${esc(it.name)}" aria-label="Chrono">⏱</button>
            ${it.video ? `<a class="icon-btn small" href="${esc(videoUrl(it.id, it.video))}" target="_blank" rel="noopener" aria-label="Vidéo">▶</a>` : ""}
          </div>
        </div>`;
      }).join("")}
      </div>
      <div class="action-bar"><button class="btn primary xl" data-action="finish">Terminer la séance →</button></div>
    </div>`;
}

function phaseSummary(a, s) {
  const h = getHistory();
  const entry = buildEntry(a);
  const v = sessionVolume(entry);
  const records = [];
  entry.exercises.forEach((e) => {
    const ex = getEx(e.id);
    const prev = exerciseSeries(e.id, h);
    if (!prev.length) return;
    const lower = ex.metric && ex.metric.lowerIsBetter;
    const usesKg = prev[0].usesKg;
    const cur = usesKg ? bestOf(e.sets, "kg", lower) : bestOf(e.sets, "reps");
    if (cur === null) return;
    const prevBest = prev.reduce((b, p) => (lower ? Math.min(b, p.value) : Math.max(b, p.value)), prev[0].value);
    if (lower ? cur < prevBest : cur > prevBest) {
      records.push(`${ex.name} : ${fmtNum(cur)} ${usesKg ? ex.metric.unit : (UNITS[e.unit] && UNITS[e.unit].seconds ? "s" : "reps")} (avant ${fmtNum(prevBest)})`);
    }
  });
  const skipped = a.exercises.filter((e) => !e.sets.some((x) => x.done)).map((e) => getEx(e.id).name);

  return `<div class="phase">
      <h1>Bravo, séance terminée !</h1>
      <div class="stats">
        <div><b>${fmtDuration((a.endedAt || Date.now()) - a.startedAt)}</b><span>durée</span></div>
        <div><b>${v.sets}</b><span>séries</span></div>
        <div><b>${v.volume.toLocaleString("fr-FR")}</b><span>kg soulevés</span></div>
      </div>
      ${records.length ? `<div class="card records"><div class="card-title">🏆 Nouveaux records</div>${records.map((r) => `<div class="small">${esc(r)}</div>`).join("")}</div>` : ""}
      ${skipped.length ? `<div class="card note warn small">Non faits : ${esc(skipped.join(", "))}</div>` : ""}
      <div class="list">${entry.exercises.map((e) => {
        const ex = getEx(e.id);
        return `<div class="card hist-line"><span>${esc(ex.name)} ${feelingIcon(e.feeling)}</span><span class="small muted">${esc(setsSummary(ex, e.sets, e.unit))}</span></div>`;
      }).join("")}</div>
      <div class="card">
        <div class="card-title">Note sur la séance</div>
        <textarea data-note="session" rows="3" placeholder="Forme du jour, sommeil, douleurs…">${esc(a.note)}</textarea>
      </div>
      <div class="action-bar col">
        <button class="btn primary xl" data-action="save-session">Enregistrer la séance</button>
        <button class="btn ghost" data-action="back-to-session">Revenir à la séance</button>
      </div>
    </div>`;
}

function menuSheet(a, s) {
  const steps = [];
  steps.push(`<button class="sheet-item ${a.phase === "warmup" ? "on" : ""}" data-action="goto-phase" data-phase="warmup"><span>Échauffement</span></button>`);
  a.exercises.forEach((e, i) => {
    const done = e.sets.filter((x) => x.done).length;
    const ex = getEx(e.id);
    steps.push(`<button class="sheet-item ${a.phase === "exercise" && a.exIndex === i ? "on" : ""}" data-action="goto-ex" data-i="${i}">
        <span>${i + 1}. ${esc(ex.name)}</span><span class="muted small">${done === e.sets.length ? "✓" : done + "/" + e.sets.length}</span></button>`);
  });
  steps.push(`<button class="sheet-item ${a.phase === "cooldown" ? "on" : ""}" data-action="goto-phase" data-phase="cooldown"><span>Retour au calme</span></button>`);
  return `<div class="sheet-backdrop" data-action="menu-close"></div>
    <div class="sheet">
      <div class="sheet-grip"></div>
      <div class="sheet-title">${esc(s.id)} · ${esc(s.title)}</div>
      <div class="sheet-list">${steps.join("")}</div>
      <div class="row">
        <button class="btn ghost grow" data-action="pause">Pause (accueil)</button>
        <button class="btn danger-ghost grow" data-action="abandon">Abandonner</button>
      </div>
    </div>`;
}

function buildEntry(a) {
  return {
    id: a.uid,
    sessionId: a.sessionId,
    startedAt: a.startedAt,
    endedAt: a.endedAt || Date.now(),
    note: a.note || "",
    exercises: a.exercises
      .map((e) => ({
        id: e.id,
        unit: e.unit,
        feeling: e.feeling,
        note: e.note || "",
        sets: e.sets.filter((x) => x.done).map((x) => ({ kg: x.kg, reps: x.reps, target: x.target }))
      }))
      .filter((e) => e.sets.length)
  };
}

/* =========================================================
   Actions
   ========================================================= */

function curEx() {
  return state.active.exercises[state.active.exIndex];
}

function setField(ei, si, f, val) {
  const e = state.active.exercises[ei];
  if (!e || !e.sets[si]) return;
  e.sets[si][f] = val;
  if (f === "kg") {
    e.sets[si].kgEdited = true;
    // Propager la charge aux séries suivantes pas encore faites
    for (let j = si + 1; j < e.sets.length; j++) {
      if (!e.sets[j].done && !e.sets[j].kgEdited) {
        e.sets[j].kg = val;
        syncInputs(ei, j, "kg", val);
      }
    }
  }
  saveActive();
}

function syncInputs(ei, si, f, val, except) {
  document.querySelectorAll(`input[data-e="${ei}"][data-s="${si}"][data-f="${f}"]`).forEach((inp) => {
    if (inp !== except) inp.value = fmtNum(val);
  });
}

function goToExercise(i) {
  const a = state.active;
  a.phase = "exercise";
  a.exIndex = Math.max(0, Math.min(a.exercises.length - 1, i));
  a.rest = null;
  state.editVideo = false;
  saveActive();
  render(true);
}

function nextExercise() {
  const a = state.active;
  if (a.exIndex < a.exercises.length - 1) goToExercise(a.exIndex + 1);
  else {
    a.phase = "cooldown";
    a.rest = null;
    saveActive();
    render(true);
  }
}

const actions = {
  nav(el) {
    state.view = el.dataset.view;
    state.menuOpen = false;
    render(true);
  },
  preview(el) {
    state.previewId = el.dataset.id;
    state.view = "preview";
    render(true);
  },
  start(el) {
    if (state.active && !confirm("Une séance est déjà en cours. La remplacer par une nouvelle ?")) return;
    startSession(el.dataset.id);
  },
  resume() {
    state.view = "session";
    requestWakeLock();
    render(true);
  },
  entry(el) {
    state.entryId = el.dataset.id;
    state.view = "entry";
    render(true);
  },
  "entry-delete"(el) {
    if (!confirm("Supprimer définitivement cette séance de l'historique ?")) return;
    saveHistory(getHistory().filter((e) => e.id !== el.dataset.id));
    state.view = "history";
    toast("Séance supprimée");
    render(true);
  },
  "warmup-toggle"(el) {
    const id = el.dataset.id;
    state.active.warmupDone[id] = !state.active.warmupDone[id];
    saveActive();
    render();
  },
  "cooldown-toggle"(el) {
    const id = el.dataset.id;
    state.active.cooldownDone[id] = !state.active.cooldownDone[id];
    saveActive();
    render();
  },
  "to-exercises"() {
    goToExercise(0);
  },
  "validate-set"() {
    const a = state.active;
    const e = curEx();
    const si = e.sets.findIndex((x) => !x.done);
    if (si < 0) return;
    e.sets[si].done = true;
    e.sets[si].doneAt = Date.now();
    // La charge validée devient la référence des séries suivantes
    for (let j = si + 1; j < e.sets.length; j++) {
      if (!e.sets[j].done && !e.sets[j].kgEdited) e.sets[j].kg = e.sets[si].kg;
    }
    const isLast = e.sets.every((x) => x.done);
    let dur = e.presc.rest_s || 60;
    // Transition : le plus long des deux repos, pour aborder l'exercice suivant récupéré
    const nextEx = a.exercises[a.exIndex + 1];
    if (isLast && nextEx) dur = Math.max(dur, nextEx.presc.rest_s || 0);
    a.rest = { endsAt: Date.now() + dur * 1000, duration: dur, exIndex: a.exIndex, setIndex: si, last: isLast };
    state.restNotified = false;
    state.lastTickSec = null;
    state.workTimer = null;
    saveActive();
    render(true);
  },
  "toggle-set"(el) {
    const e = curEx();
    const set = e.sets[+el.dataset.s];
    set.done = !set.done;
    saveActive();
    render();
  },
  "add-set"() {
    const e = curEx();
    const lastSet = e.sets[e.sets.length - 1];
    e.sets.push({ kg: lastSet ? lastSet.kg : null, reps: lastSet ? lastSet.target : e.presc.reps_max, target: lastSet ? lastSet.target : e.presc.reps_max, done: false });
    saveActive();
    render();
  },
  "remove-set"() {
    const e = curEx();
    if (e.sets.length <= 1) return;
    const idx = e.sets.map((x) => x.done).lastIndexOf(false);
    e.sets.splice(idx >= 0 ? idx : e.sets.length - 1, 1);
    saveActive();
    render();
  },
  step(el) {
    const ei = +el.dataset.e, si = +el.dataset.s, f = el.dataset.f, d = parseFloat(el.dataset.d);
    const set = state.active.exercises[ei].sets[si];
    let v = set[f];
    if (v === null || v === undefined || isNaN(v)) v = 0;
    v = Math.max(0, round2(v + d));
    setField(ei, si, f, v);
    syncInputs(ei, si, f, v);
  },
  "rest-add"(el) {
    const r = state.active.rest;
    const d = parseInt(el.dataset.d, 10);
    const now = Date.now();
    r.endsAt = Math.max(now, r.endsAt + d * 1000);
    r.duration = Math.max(1, r.duration + d);
    if (r.endsAt > now) state.restNotified = false;
    saveActive();
    tick();
  },
  "rest-skip"() {
    const a = state.active;
    const r = a.rest;
    a.rest = null;
    saveActive();
    if (r && r.last) nextExercise();
    else render(true);
  },
  feeling(el) {
    const a = state.active;
    const e = a.exercises[a.rest ? a.rest.exIndex : a.exIndex];
    e.feeling = e.feeling === el.dataset.v ? null : el.dataset.v;
    saveActive();
    document.querySelectorAll('[data-action="feeling"]').forEach((b) => b.classList.toggle("on", b.dataset.v === e.feeling));
  },
  "ex-prev"() {
    goToExercise(state.active.exIndex - 1);
  },
  "ex-next"() {
    nextExercise();
  },
  "goto-ex"(el) {
    state.menuOpen = false;
    goToExercise(+el.dataset.i);
  },
  "goto-phase"(el) {
    const a = state.active;
    a.phase = el.dataset.phase;
    a.rest = null;
    state.menuOpen = false;
    saveActive();
    render(true);
  },
  finish() {
    const a = state.active;
    a.phase = "summary";
    a.endedAt = Date.now();
    saveActive();
    render(true);
  },
  "back-to-session"() {
    const a = state.active;
    a.phase = "cooldown";
    delete a.endedAt;
    saveActive();
    render(true);
  },
  "save-session"() {
    const a = state.active;
    const entry = buildEntry(a);
    const h = getHistory().filter((x) => x.id !== entry.id);
    if (entry.exercises.length) {
      h.push(entry);
      saveHistory(h);
    }
    state.active = null;
    saveActive();
    releaseWakeLock();
    state.view = "home";
    toast(entry.exercises.length ? "Séance enregistrée 💾" : "Séance vide, rien n'a été enregistré");
    render(true);
  },
  "menu-open"() {
    state.menuOpen = true;
    render();
  },
  "menu-close"() {
    state.menuOpen = false;
    render();
  },
  pause() {
    state.menuOpen = false;
    state.view = "home";
    releaseWakeLock();
    render(true);
  },
  abandon() {
    if (!confirm("Abandonner la séance ? Rien ne sera enregistré.")) return;
    state.active = null;
    state.menuOpen = false;
    saveActive();
    releaseWakeLock();
    state.view = "home";
    render(true);
  },
  "work-timer"(el) {
    const sec = parseInt(el.dataset.sec, 10);
    state.workTimer = { endsAt: Date.now() + sec * 1000, duration: sec, label: el.dataset.label || sec + " s", notified: false };
    state.lastTickSec = null;
    render();
  },
  "work-timer-stop"() {
    state.workTimer = null;
    render();
  },
  "video-edit"() {
    state.editVideo = !state.editVideo;
    render();
    const inp = document.getElementById("video-input");
    if (inp) inp.focus();
  },
  "video-cancel"() {
    state.editVideo = false;
    render();
  },
  "video-save"(el) {
    const v = (document.getElementById("video-input").value || "").trim();
    if (v && !/^https?:\/\//i.test(v)) { toast("Le lien doit commencer par http(s)://"); return; }
    if (v) state.videos[el.dataset.id] = v;
    else delete state.videos[el.dataset.id];
    Store.save(KEYS.videos, state.videos);
    state.editVideo = false;
    toast("Lien vidéo enregistré");
    render();
  },
  "video-reset"(el) {
    delete state.videos[el.dataset.id];
    Store.save(KEYS.videos, state.videos);
    state.editVideo = false;
    render();
  },
  "videos-reset"() {
    if (!confirm("Effacer tous tes liens vidéo perso ?")) return;
    state.videos = {};
    Store.save(KEYS.videos, state.videos);
    render();
  },
  "test-sound"() {
    unlockAudio();
    const was = state.settings.sound;
    state.settings.sound = true;
    beepEnd();
    state.settings.sound = was;
  },
  export: exportData,
  import() {
    document.getElementById("import-file").click();
  },
  "reset-all"() {
    if (!confirm("Effacer TOUT l'historique de ce téléphone ? Cette action est définitive.")) return;
    if (!confirm("Vraiment sûr ? Pense à exporter une sauvegarde avant.")) return;
    saveHistory([]);
    toast("Historique effacé");
    render(true);
  }
};

async function exportData() {
  const data = {
    app: "renfo-tennis",
    version: 1,
    exportedAt: new Date().toISOString(),
    history: getHistory(),
    videos: state.videos,
    settings: state.settings
  };
  const name = "renfo-tennis-" + new Date().toISOString().slice(0, 10) + ".json";
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Sauvegarde Renfo Tennis" });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.history)) throw new Error("format");
      const current = getHistory();
      const ids = new Set(current.map((e) => e.id));
      const valid = data.history.filter((e) => e && e.id && e.sessionId && e.startedAt && Array.isArray(e.exercises));
      const fresh = valid.filter((e) => !ids.has(e.id));
      if (!confirm(`Importer ${fresh.length} nouvelle(s) séance(s) ? (${valid.length - fresh.length} déjà présente(s))`)) return;
      saveHistory(current.concat(fresh));
      if (data.videos && typeof data.videos === "object") {
        state.videos = Object.assign({}, data.videos, state.videos);
        Store.save(KEYS.videos, state.videos);
      }
      toast(fresh.length + " séance(s) importée(s)");
      render();
    } catch (e) {
      toast("Fichier non reconnu");
    }
  };
  reader.readAsText(file);
}

/* =========================================================
   Événements
   ========================================================= */

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) {
    ev.preventDefault();
    fn(el);
  }
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.matches("input.num") && state.active) {
    setField(+t.dataset.e, +t.dataset.s, t.dataset.f, parseNum(t.value));
    syncInputs(+t.dataset.e, +t.dataset.s, t.dataset.f, parseNum(t.value), t);
  } else if (t.matches("textarea[data-note]") && state.active) {
    if (t.dataset.note === "ex") state.active.exercises[+t.dataset.e].note = t.value;
    else state.active.note = t.value;
    saveActive();
  }
});

document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.matches("[data-setting]")) {
    state.settings[t.dataset.setting] = t.checked;
    saveSettings();
    if (t.dataset.setting === "wakeLock" && !t.checked) releaseWakeLock();
  } else if (t.matches('[data-change="progress-ex"]')) {
    state.progressEx = t.value;
    render();
  } else if (t.id === "import-file" && t.files && t.files[0]) {
    importData(t.files[0]);
    t.value = "";
  } else if (t.matches("input.num")) {
    t.value = fmtNum(parseNum(t.value));
  }
});

// Sélectionner tout le contenu d'un champ au toucher : plus rapide à corriger
document.addEventListener("focusin", (ev) => {
  if (ev.target.matches("input.num")) setTimeout(() => ev.target.select(), 0);
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (state.active && state.view === "session") requestWakeLock();
    tick();
  }
});

/* =========================================================
   Chronos
   ========================================================= */

function tick() {
  const a = state.active;
  const now = Date.now();
  if (a && state.view === "session") {
    const el = document.getElementById("elapsed");
    if (el) el.textContent = fmtClock(((a.endedAt || now) - a.startedAt) / 1000);

    if (a.rest) {
      const r = a.rest;
      const rem = Math.max(0, (r.endsAt - now) / 1000);
      const sec = Math.ceil(rem);
      const t = document.getElementById("rest-time");
      const ring = document.getElementById("ring-fg");
      const lbl = document.getElementById("rest-label");
      const box = document.getElementById("rest");
      if (t) t.textContent = rem <= 0 ? "GO" : fmtClock(sec);
      if (ring) ring.setAttribute("stroke-dashoffset", (326.73 * (1 - Math.min(1, rem / r.duration))).toFixed(1));
      if (lbl) lbl.textContent = rem <= 0 ? "C'est reparti !" : "Récupération";
      if (box) box.classList.toggle("finished", rem <= 0);
      if (rem > 0 && sec <= 3 && sec !== state.lastTickSec) {
        state.lastTickSec = sec;
        beepTick();
      }
      if (rem <= 0 && !state.restNotified) {
        state.restNotified = true;
        // Ne biper que si la fin vient d'arriver (pas en rouvrant l'appli 10 min après)
        if (now - r.endsAt < 5000) beepEnd();
      }
    }
  }
  const w = state.workTimer;
  if (w) {
    const rem = Math.max(0, (w.endsAt - now) / 1000);
    const sec = Math.ceil(rem);
    const t = document.getElementById("work-time");
    const box = document.getElementById("work-timer");
    if (t) t.textContent = rem <= 0 ? "Terminé !" : fmtClock(sec);
    if (box) box.classList.toggle("finished", rem <= 0);
    if (rem > 0 && sec <= 3 && sec !== state.lastTickSec && !(a && a.rest)) {
      state.lastTickSec = sec;
      beepTick();
    }
    if (rem <= 0 && !w.notified) {
      w.notified = true;
      beepEnd();
      setTimeout(() => {
        if (state.workTimer === w) { state.workTimer = null; render(); }
      }, 4000);
    }
  }
}
setInterval(tick, 250);

/* =========================================================
   Rendu
   ========================================================= */

function render(scrollTop) {
  let html;
  switch (state.view) {
    case "session": html = viewSession(); break;
    case "preview": html = viewPreview(); break;
    case "history": html = viewHistory(); break;
    case "entry": html = viewEntry(); break;
    case "progress": html = viewProgress(); break;
    case "settings": html = viewSettings(); break;
    default: html = viewHome();
  }
  $app.innerHTML = html;
  document.body.classList.toggle("in-session", state.view === "session");
  document.body.classList.toggle("overlay-open", !!(state.active && state.active.rest && state.view === "session") || state.menuOpen);
  if (scrollTop) window.scrollTo(0, 0);
  const rest = document.getElementById("rest");
  if (rest && scrollTop) rest.scrollTop = 0;
}

render();
if (state.active && state.view === "session") requestWakeLock();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
