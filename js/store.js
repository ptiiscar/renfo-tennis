/*
 * Stockage local (sur le téléphone) et logique métier :
 * historique, dernière perf, suggestion de charge, séance du jour.
 */

const KEYS = {
  history: "rt.history.v1",
  active: "rt.active.v1",
  videos: "rt.videos.v1",
  settings: "rt.settings.v1"
};

const Store = {
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  },
  save(key, value) {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error("Sauvegarde impossible", e);
    }
  }
};

/* ---------- Accès au programme ---------- */

function getSession(id) {
  return PROGRAM.sessions.find((s) => s.id === id);
}

function getEx(id) {
  const c = PROGRAM.catalog[id];
  return c ? Object.assign({ id }, c) : { id, name: id, zone: "", equipment: "", cue: "", metric: null, progression: { type: "none" } };
}

/* ---------- Utilitaires ---------- */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function fmtNum(n) {
  if (n === null || n === undefined || n === "" || isNaN(n)) return "";
  return String(round2(Number(n))).replace(".", ",");
}

function parseNum(s) {
  if (s === null || s === undefined) return null;
  const v = parseFloat(String(s).replace(",", ".").replace(/[^0-9.\-]/g, ""));
  return isNaN(v) ? null : v;
}

function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m + ":" + String(s).padStart(2, "0");
}

function fmtDuration(ms) {
  const min = Math.round(ms / 60000);
  if (min < 60) return min + " min";
  return Math.floor(min / 60) + " h " + String(min % 60).padStart(2, "0");
}

function fmtDate(ts, opts) {
  return new Date(ts).toLocaleDateString("fr-FR", opts || { day: "numeric", month: "short" });
}

function fmtRest(sec) {
  if (sec < 60) return sec + " s";
  return sec % 60 === 0 ? sec / 60 + " min" : fmtClock(sec);
}

function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function repsLabel(p) {
  const u = UNITS[p.unit] || UNITS.reps;
  const r = p.reps_min === p.reps_max ? p.reps_min : p.reps_min + "-" + p.reps_max;
  return r + " " + u.short;
}

/* ---------- Historique ---------- */

function getHistory() {
  return Store.load(KEYS.history, []).sort((a, b) => a.startedAt - b.startedAt);
}

function saveHistory(list) {
  Store.save(KEYS.history, list);
}

/** Dernière fois où l'exercice a été fait (au moins une série validée). */
function lastPerf(exId, history) {
  history = history || getHistory();
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i];
    const e = (h.exercises || []).find((x) => x.id === exId && x.sets && x.sets.length);
    if (e) return { date: h.startedAt, sessionId: h.sessionId, sets: e.sets, unit: e.unit, feeling: e.feeling, note: e.note };
  }
  return null;
}

function bestOf(sets, field, lower) {
  const vals = sets.map((s) => s[field]).filter((v) => v !== null && v !== undefined && !isNaN(v));
  if (!vals.length) return null;
  return lower ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
}

/** Texte compact d'une liste de séries : « 80 kg × 5 · 5 · 5 · 4 ». */
function setsSummary(ex, sets, unitKey) {
  if (!sets || !sets.length) return "—";
  const unit = ex.metric ? " " + ex.metric.unit : "";
  const secs = !!(UNITS[unitKey] && UNITS[unitKey].seconds);
  const r = (s) => (s.reps === null || s.reps === undefined ? "?" : fmtNum(s.reps) + (secs ? " s" : ""));
  if (!ex.metric) return sets.map(r).join(" · ");
  const kgs = sets.map((s) => s.kg);
  const same = kgs.every((k) => k === kgs[0]);
  if (ex.metric.lowerIsBetter) return sets.map((s) => (s.kg === null || s.kg === undefined ? "?" : fmtNum(s.kg) + unit)).join(" · ");
  if (same) return (kgs[0] === null || kgs[0] === undefined ? "" : fmtNum(kgs[0]) + unit + " × ") + sets.map(r).join(" · ");
  return sets.map((s) => (s.kg === null || s.kg === undefined ? "" : fmtNum(s.kg) + unit + "×") + r(s)).join(" · ");
}

/* ---------- Suggestion de charge pour la prochaine séance ---------- */

/**
 * Renvoie { kg, reps: [par série], message, kind } à partir de la dernière perf
 * et de la règle de progression de l'exercice.
 */
function planFor(p, history) {
  const ex = getEx(p.id);
  const prog = ex.progression || { type: "none" };
  const last = lastPerf(p.id, history);
  const nSets = p.sets;
  let kg = null;
  let reps = p.reps_max;
  let message = "";
  let kind = "info";

  if (!last) {
    if (ex.suggest_from) {
      const ref = lastPerf(ex.suggest_from, history);
      const refKg = ref ? bestOf(ref.sets, "kg") : null;
      if (refKg !== null) {
        kg = refKg;
        message = "Charge de référence : tes séries de 5 au trap bar (" + fmtNum(refKg) + " kg).";
      }
    }
    if (!message) {
      if (prog.type === "speed") message = ex.metric && ex.metric.unit === "kg" ? "Première fois : charge légère, vitesse maximale." : "Vitesse maximale, arrête la série dès que ça ralentit.";
      else if (prog.type === "time") message = "Première fois : tiens " + p.reps_min + " s proprement, bassin aligné.";
      else if (!ex.metric) message = "Première fois : concentre-toi sur la technique.";
      else message = "Première fois : choisis une charge où il te reste 2-3 reps en réserve.";
    }
    return { kg, reps: Array(nSets).fill(reps), message, kind };
  }

  const done = last.sets;
  const lower = ex.metric && ex.metric.lowerIsBetter;
  const topKg = ex.metric ? bestOf(done, "kg", lower) : null;
  const complete = done.length >= nSets && last.feeling !== "dur";
  const tooHard = last.feeling === "dur";
  const targetOf = (s) => (s.target !== null && s.target !== undefined ? s.target : p.reps_max);

  switch (prog.type) {
    case "load": {
      const allTop = complete && done.every((s) => (s.reps || 0) >= p.reps_max);
      if (allTop && topKg !== null) {
        kg = round2(topKg + prog.inc);
        reps = p.reps_min;
        message = "Objectif atteint la dernière fois → +" + fmtNum(prog.inc) + " kg" + (p.reps_min < p.reps_max ? ", retour à " + p.reps_min + " reps." : ".");
        kind = "up";
      } else {
        kg = topKg;
        if (p.reps_min < p.reps_max) {
          const minDone = bestOf(done, "reps", true) || p.reps_min;
          reps = Math.min(p.reps_max, Math.max(p.reps_min, minDone + (tooHard ? 0 : 1)));
          message = "Même charge : vise " + p.reps_max + " reps sur toutes les séries avant d'augmenter.";
        } else {
          message = tooHard
            ? "C'était dur la dernière fois : même charge, cherche des reps propres."
            : "Même charge : réussis les " + nSets + " × " + p.reps_max + " à RIR 2 pour monter.";
        }
      }
      break;
    }
    case "reps_then_load": {
      const allTarget = complete && done.every((s) => (s.reps || 0) >= prog.target);
      if (allTarget) {
        kg = round2((topKg || 0) + prog.inc);
        reps = p.reps_min;
        message = prog.target + " reps atteintes → +" + fmtNum(prog.inc) + " kg, retour à " + p.reps_min + " reps.";
        kind = "up";
      } else {
        kg = topKg;
        const allHit = complete && done.every((s) => (s.reps || 0) >= targetOf(s));
        const prevTarget = Math.max(p.reps_min, bestOf(done.map((s) => ({ t: targetOf(s) })), "t") || p.reps_min);
        reps = Math.min(prog.target, allHit ? prevTarget + 1 : prevTarget);
        message = allHit
          ? "Bien tenu → " + reps + " reps cette fois (objectif " + prog.target + " avant d'ajouter du poids)."
          : "Charge légère : monte progressivement vers " + prog.target + " reps.";
        if (allHit) kind = "up";
      }
      break;
    }
    case "time": {
      const prevTarget = Math.max(p.reps_min, bestOf(done.map((s) => ({ t: targetOf(s) })), "t") || p.reps_min);
      const allHit = complete && done.every((s) => (s.reps || 0) >= prevTarget);
      if (allHit && prevTarget < prog.max) {
        reps = Math.min(prog.max, prevTarget + prog.inc);
        message = prevTarget + " s tenues proprement → " + reps + " s cette fois.";
        kind = "up";
      } else {
        reps = prevTarget;
        message = prevTarget >= prog.max ? "Maximum atteint (" + prog.max + " s) : garde la qualité." : "Tiens " + prevTarget + " s proprement sur les " + nSets + " séries pour progresser.";
      }
      break;
    }
    case "speed": {
      kg = lower ? null : topKg;
      message = lower
        ? "Meilleur chrono : " + fmtNum(topKg) + " s. Vitesse max à chaque essai."
        : "Vitesse max. Arrête la série dès que ça ralentit.";
      break;
    }
    default:
      kg = topKg;
  }
  if (ex.metric && ex.metric.noPrefill) kg = null;
  return { kg, reps: Array(nSets).fill(reps), message, kind };
}

/* ---------- Séance du jour ---------- */

function nextSessionId(history) {
  history = history || getHistory();
  const order = PROGRAM.schedule.map((s) => s.session);
  for (let i = history.length - 1; i >= 0; i--) {
    const idx = order.indexOf(history[i].sessionId);
    if (idx >= 0) return order[(idx + 1) % order.length];
  }
  return order[0];
}

/* ---------- Statistiques ---------- */

/** Points de progression d'un exercice : [{date, value, sets}] */
function exerciseSeries(exId, history) {
  history = history || getHistory();
  const ex = getEx(exId);
  const lower = ex.metric && ex.metric.lowerIsBetter;
  const pts = [];
  history.forEach((h) => {
    const e = (h.exercises || []).find((x) => x.id === exId && x.sets && x.sets.length);
    if (!e) return;
    const v = ex.metric ? bestOf(e.sets, "kg", lower) : null;
    const value = v !== null ? v : bestOf(e.sets, "reps");
    if (value === null) return;
    pts.push({ date: h.startedAt, value, sets: e.sets, sessionId: h.sessionId, usesKg: v !== null });
  });
  return pts;
}

function sessionVolume(entry) {
  let vol = 0;
  let sets = 0;
  (entry.exercises || []).forEach((e) => {
    const ex = getEx(e.id);
    (e.sets || []).forEach((s) => {
      sets++;
      if (ex.metric && ex.metric.unit === "kg" && s.kg && s.reps) vol += s.kg * s.reps;
    });
  });
  return { volume: Math.round(vol), sets };
}
