/* KAIZEN – Trainingslogbuch (Vanilla JS, rein lokal) */
'use strict';

/* =========================================================
   Hilfsfunktionen
   ========================================================= */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const deep = (o) => JSON.parse(JSON.stringify(o));
const NF0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const NF1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const fmtN = (n) => NF0.format(Math.round(n || 0));
const fmtW = (n) => NF1.format(Math.round((n || 0) * 10) / 10);
const fmtVol = (kg) => kg >= 10000 ? `${NF1.format(kg / 1000)} t` : `${fmtN(kg)} kg`;
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const todayKey = () => dayKey(Date.now());
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const startOfWeek = (d) => { const x = startOfDay(d); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); };
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const fmtDate = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDateShort = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const fmtTime = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function fmtDur(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
function fmtDurWords(sec) {
  const m = Math.round((sec || 0) / 60);
  if (m < 60) return `${m} Min.`;
  return `${Math.floor(m / 60)} Std. ${pad(m % 60)} Min.`;
}
const fmtRest = (s) => `${Math.floor(s / 60)}:${pad(Math.max(0, s % 60))}`;
const parseNum = (v) => { if (v === '' || v == null) return NaN; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
/** Geschätztes 1RM (Epley-Formel); nur sinnvoll bis ca. 12–15 Wdh. */
function e1rm(w, r) {
  if (!(w > 0) || !(r > 0)) return 0;
  if (r === 1) return w;
  return w * (1 + Math.min(r, 30) / 30);
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7c1.8 0 3.3-.5 4.6-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.8 3 3.5 4.3 3.5 7.6A3.5 3.5 0 0 1 12 14a3.5 3.5 0 0 1-3.5-3.4c0-1.1.4-2 1-2.8C7.5 9 6 11.4 6 14a6 6 0 0 0 12 0c0-5-3.5-8.6-6-11Z"/></svg>',
  target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/></svg>',
  layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4.5A3.5 3.5 0 0 0 8 10M16 6h3.5A3.5 3.5 0 0 1 16 10M12 13v4M8.5 20h7M9.5 17h5v3h-5z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19 13 11"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>'
};

/* =========================================================
   Speicher (localStorage, getrennte Schlüssel, robust)
   ========================================================= */
const KEYS = {
  workouts: 'overdrive.workouts.v1',
  active: 'overdrive.activeWorkout.v1',
  customEx: 'overdrive.customExercises.v1',
  exOverrides: 'overdrive.exerciseOverrides.v1',
  hiddenEx: 'overdrive.hiddenExercises.v1',
  templates: 'overdrive.templates.v1',
  hiddenTpl: 'overdrive.hiddenTemplates.v1',
  settings: 'overdrive.settings.v1',
  game: 'overdrive.game.v1',
  ui: 'overdrive.ui.v1'
};
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
let storageOk = true;
function load(key, fallback, validate) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    return validate(v) ? v : fallback;
  } catch (e) { return fallback; }
}
function save(name) {
  try {
    localStorage.setItem(KEYS[name], JSON.stringify(S[name]));
    storageOk = true;
  } catch (e) {
    if (storageOk) toast('Speichern fehlgeschlagen – ist der Browser-Speicher voll oder gesperrt?');
    storageOk = false;
  }
}

function sanitizeSets(sets) {
  return (Array.isArray(sets) ? sets : []).filter(isObj).map(s => ({ w: s.w == null ? '' : s.w, r: s.r == null ? '' : s.r, done: !!s.done }));
}
function sanitizeWorkout(w) {
  if (!isObj(w) || !Array.isArray(w.exercises)) return null;
  const start = Number(w.start) || Number(w.end) || Date.now();
  const end = Number(w.end) || start;
  return {
    id: String(w.id || uid()), name: String(w.name || 'Training'), start, end,
    duration: Number(w.duration) || Math.round((end - start) / 1000),
    templateId: w.templateId || null,
    exercises: w.exercises.filter(isObj).map(e => ({
      exId: String(e.exId || ''), variantId: String(e.variantId || ''),
      name: String(e.name || 'Übung'), variantName: String(e.variantName || ''),
      primary: Array.isArray(e.primary) ? e.primary.filter(m => MUSCLES[m]) : [],
      secondary: Array.isArray(e.secondary) ? e.secondary.filter(m => MUSCLES[m]) : [],
      sets: (Array.isArray(e.sets) ? e.sets : []).filter(isObj).map(s => ({ w: Number(s.w) || 0, r: Number(s.r) || 0 })).filter(s => s.r > 0)
    })).filter(e => e.sets.length)
  };
}
function sanitizeActive(a) {
  if (!isObj(a) || !Array.isArray(a.items)) return null;
  return {
    id: String(a.id || uid()), name: String(a.name || 'Training'), start: Number(a.start) || Date.now(),
    templateId: a.templateId || null,
    items: a.items.filter(isObj).map(i => ({ uid: String(i.uid || uid()), exId: String(i.exId || ''), variantId: String(i.variantId || ''), sets: sanitizeSets(i.sets) })),
    rest: isObj(a.rest) ? { dur: clamp(Number(a.rest.dur) || 90, 10, 900), endAt: Number(a.rest.endAt) || null, left: a.rest.left == null ? null : Number(a.rest.left) } : null
  };
}

const DEFAULT_SETTINGS = { restDefault: 90, autoRest: true, name: '', sound: true };
const S = {
  workouts: [], active: null, customEx: [], exOverrides: {}, hiddenEx: [], templates: [], hiddenTpl: [],
  settings: { ...DEFAULT_SETTINGS },
  game: { ledger: {}, streak: { current: 0, best: 0, updated: '' }, titles: [] },
  ui: {}
};
function loadAll() {
  S.workouts = load(KEYS.workouts, [], Array.isArray).map(sanitizeWorkout).filter(Boolean).sort((a, b) => b.end - a.end);
  S.active = sanitizeActive(load(KEYS.active, null, isObj));
  S.customEx = load(KEYS.customEx, [], Array.isArray).filter(e => isObj(e) && e.id && e.name && Array.isArray(e.variants) && e.variants.length).map(normalizeExercise);
  S.exOverrides = load(KEYS.exOverrides, {}, isObj);
  Object.keys(S.exOverrides).forEach(k => { if (!isObj(S.exOverrides[k])) delete S.exOverrides[k]; });
  S.hiddenEx = load(KEYS.hiddenEx, [], Array.isArray).map(String);
  S.templates = load(KEYS.templates, [], Array.isArray).filter(t => isObj(t) && t.id && Array.isArray(t.items)).map(normalizeTemplate);
  S.hiddenTpl = load(KEYS.hiddenTpl, [], Array.isArray).map(String);
  S.settings = { ...DEFAULT_SETTINGS, ...load(KEYS.settings, {}, isObj) };
  S.settings.restDefault = clamp(Number(S.settings.restDefault) || 90, 10, 900);
  const g = load(KEYS.game, {}, isObj);
  S.game = { ledger: isObj(g.ledger) ? g.ledger : {}, streak: isObj(g.streak) ? { current: Number(g.streak.current) || 0, best: Number(g.streak.best) || 0, updated: String(g.streak.updated || '') } : { current: 0, best: 0, updated: '' }, titles: Array.isArray(g.titles) ? g.titles.map(String) : [] };
  Object.keys(S.game.ledger).forEach(k => { const e = S.game.ledger[k]; if (!isObj(e) || !Number.isFinite(Number(e.xp))) delete S.game.ledger[k]; });
  S.ui = load(KEYS.ui, {}, isObj);
}

/* =========================================================
   Übungen
   ========================================================= */
function normalizeVariant(v, i) {
  return {
    id: String(v.id || ('v' + i)), name: String(v.name || `Variante ${i + 1}`),
    primary: (Array.isArray(v.primary) ? v.primary : []).filter(m => MUSCLES[m]),
    secondary: (Array.isArray(v.secondary) ? v.secondary : []).filter(m => MUSCLES[m]),
    hint: String(v.hint || ''), muscles: String(v.muscles || '')
  };
}
function normalizeExercise(e) {
  return {
    id: String(e.id), name: String(e.name), group: GROUPS.includes(e.group) ? e.group : 'Core',
    equipment: String(e.equipment || 'Körpergewicht').slice(0, 80),
    tips: String(e.tips || ''), custom: !!e.custom,
    variants: (Array.isArray(e.variants) && e.variants.length ? e.variants : [{ id: 'std', name: 'Standard' }]).map(normalizeVariant)
  };
}
const BUILTIN_EX_MAP = Object.fromEntries(BUILTIN_EXERCISES.map(e => [e.id, e]));
function getEx(id) {
  if (BUILTIN_EX_MAP[id]) {
    const o = S.exOverrides[id];
    if (o) { try { return { ...normalizeExercise({ ...BUILTIN_EX_MAP[id], ...o, id }), builtin: true, modified: true }; } catch (e) { /* Fallback */ } }
    return { ...normalizeExercise(BUILTIN_EX_MAP[id]), builtin: true, modified: false };
  }
  const c = S.customEx.find(e => e.id === id);
  return c ? { ...c, custom: true, builtin: false } : null;
}
function allExercises(includeHidden) {
  const list = BUILTIN_EXERCISES.map(e => getEx(e.id)).concat(S.customEx.map(e => getEx(e.id)));
  return list.filter(e => e && (includeHidden || !S.hiddenEx.includes(e.id)));
}
function getVariant(ex, vid) { return ex ? (ex.variants.find(v => v.id === vid) || ex.variants[0]) : null; }
const exKey = (exId, vid) => `${exId}|${vid}`;
function itemInfo(exId, vid) {
  const ex = getEx(exId); const v = getVariant(ex, vid);
  if (ex && v) return { name: ex.name, variantName: v.name, primary: v.primary, secondary: v.secondary, ex, v };
  // Gelöschte Übung: letzte Info aus dem Verlauf
  for (const w of S.workouts) for (const e of w.exercises) if (e.exId === exId && e.variantId === vid) return { name: e.name, variantName: e.variantName, primary: e.primary, secondary: e.secondary, ex: null, v: null };
  return { name: 'Unbekannte Übung', variantName: '', primary: [], secondary: [], ex: null, v: null };
}

/* =========================================================
   Vorlagen
   ========================================================= */
function normalizeTemplate(t) {
  return {
    id: String(t.id), name: String(t.name || 'Vorlage'), desc: String(t.desc || ''),
    items: t.items.filter(isObj).map(i => ({ exId: String(i.exId), variantId: String(i.variantId || ''), sets: clamp(parseInt(i.sets, 10) || 3, 1, 20), reps: clamp(parseInt(i.reps, 10) || 10, 1, 999) }))
  };
}
const BUILTIN_TPL_IDS = BUILTIN_TEMPLATES.map(t => t.id);
function allTemplates(includeHidden) {
  const list = BUILTIN_TEMPLATES.map(b => {
    const o = S.templates.find(t => t.id === b.id);
    return { ...(o ? normalizeTemplate(o) : normalizeTemplate(b)), builtin: true, modified: !!o };
  }).concat(S.templates.filter(t => !BUILTIN_TPL_IDS.includes(t.id)).map(t => ({ ...t, builtin: false })));
  return list.filter(t => includeHidden || !S.hiddenTpl.includes(t.id));
}
const getTpl = (id) => allTemplates(true).find(t => t.id === id);
function saveTemplate(tpl) {
  const clean = normalizeTemplate(tpl);
  const i = S.templates.findIndex(t => t.id === clean.id);
  if (i >= 0) S.templates[i] = clean; else S.templates.push(clean);
  save('templates');
}

/* =========================================================
   Auswertungen
   ========================================================= */
function workoutVolume(w) { let v = 0; w.exercises.forEach(e => e.sets.forEach(s => { v += (s.w || 0) * (s.r || 0); })); return v; }
function workoutSets(w) { return w.exercises.reduce((n, e) => n + e.sets.length, 0); }
function sessionsFor(key) {
  const out = [];
  [...S.workouts].sort((a, b) => a.end - b.end).forEach(w => {
    const ex = w.exercises.filter(e => exKey(e.exId, e.variantId) === key);
    if (!ex.length) return;
    let best = 0, maxW = 0, vol = 0, bestSet = null, reps = 0;
    ex.forEach(e => e.sets.forEach(s => {
      const est = e1rm(s.w, s.r);
      if (est > best) { best = est; bestSet = s; }
      maxW = Math.max(maxW, s.w); vol += s.w * s.r; reps += s.r;
    }));
    out.push({ id: w.id, date: w.end, best, maxW, vol, reps, bestSet, sets: ex.flatMap(e => e.sets) });
  });
  return out;
}
function prevSetsFor(exId, vid) {
  for (const w of S.workouts) {
    const e = w.exercises.find(x => x.exId === exId && x.variantId === vid);
    if (e) return { sets: e.sets, date: w.end };
  }
  return null;
}
function trainedKeys() {
  const seen = new Map();
  S.workouts.forEach(w => w.exercises.forEach(e => { const k = exKey(e.exId, e.variantId); if (!seen.has(k)) seen.set(k, e); }));
  return Array.from(seen.entries()).map(([k, e]) => { const inf = itemInfo(e.exId, e.variantId); return { key: k, label: `${inf.name} – ${inf.variantName}` }; });
}
function muscleLoad(days) {
  const since = days ? startOfDay(addDays(Date.now(), -(days - 1))).getTime() : 0;
  const load = {}; Object.keys(MUSCLES).forEach(m => { load[m] = 0; });
  const byMuscleEx = {};
  S.workouts.filter(w => w.end >= since).forEach(w => w.exercises.forEach(e => {
    const n = e.sets.length;
    const expand = (l) => [...new Set(l.flatMap(m => m === 'shoulders' ? DELTS : [m]))];
    const pri = expand(e.primary), sec = expand(e.secondary).filter(m => !pri.includes(m));
    pri.forEach(m => { load[m] += n; (byMuscleEx[m] = byMuscleEx[m] || {})[e.name] = ((byMuscleEx[m] || {})[e.name] || 0) + n; });
    sec.forEach(m => { load[m] += n * 0.5; (byMuscleEx[m] = byMuscleEx[m] || {})[e.name] = ((byMuscleEx[m] || {})[e.name] || 0) + n * 0.5; });
  }));
  return { load, byMuscleEx };
}
function dayStats(key) {
  const ws = S.workouts.filter(w => dayKey(w.end) === key);
  const st = { workouts: ws.length, sets: 0, volume: 0, exercises: 0, minutes: 0, prs: 0, area: { ober: 0, unter: 0, core: 0, arme: 0 } };
  const exs = new Set();
  const dayStart = fromKey(key).getTime();
  ws.forEach(w => {
    st.minutes = Math.max(st.minutes, Math.round(w.duration / 60));
    w.exercises.forEach(e => {
      exs.add(exKey(e.exId, e.variantId));
      st.sets += e.sets.length;
      e.sets.forEach(s => { st.volume += s.w * s.r; });
      ['ober', 'unter', 'core', 'arme'].forEach(a => { if (e.primary.some(m => MUSCLE_FILTERS[a].muscles.includes(m))) st.area[a] += e.sets.length; });
    });
  });
  st.exercises = exs.size;
  exs.forEach(k => {
    let prior = 0, today = 0;
    S.workouts.forEach(w => w.exercises.forEach(e => {
      if (exKey(e.exId, e.variantId) !== k) return;
      const b = Math.max(0, ...e.sets.map(s => e1rm(s.w, s.r)));
      if (w.end < dayStart) prior = Math.max(prior, b); else if (dayKey(w.end) === key) today = Math.max(today, b);
    }));
    if (prior > 0 && today > prior) st.prs++;
  });
  return st;
}

/* =========================================================
   XP, Ränge, Streak, Quests
   ========================================================= */
const totalXP = () => Object.values(S.game.ledger).reduce((s, e) => s + (Number(e.xp) || 0), 0);
function rankInfo(xp) {
  let idx = 0; RANKS.forEach((r, i) => { if (xp >= r.xp) idx = i; });
  const cur = RANKS[idx], next = RANKS[idx + 1] || null;
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { idx, level: idx + 1, cur, next, pct: clamp(pct, 0, 1), toNext: next ? Math.max(0, next.xp - xp) : 0 };
}
const rankImg = (r) => `assets/${r.img}`;
function addXP(key, xp, label) { S.game.ledger[key] = { xp, label, t: Date.now(), day: todayKey() }; save('game'); }
function removeXP(key) { delete S.game.ledger[key]; save('game'); }
/** Aktiv-Tage: Tage mit gespeichertem Training oder abgeschlossener Quest */
function activeDays() {
  const set = new Set(S.workouts.map(w => dayKey(w.end)));
  Object.entries(S.game.ledger).forEach(([k, e]) => { if (k.startsWith('q:') && e.day) set.add(e.day); });
  return set;
}
function updateStreak() {
  const days = activeDays();
  let d = startOfDay(Date.now());
  if (!days.has(dayKey(d))) d = addDays(d, -1);
  let cur = 0; while (days.has(dayKey(d))) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  Array.from(days).sort().forEach(k => {
    const t = fromKey(k);
    run = prev && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  });
  const st = { current: cur, best: Math.max(best, cur, S.game.streak.best || 0), updated: todayKey() };
  if (st.current !== S.game.streak.current || st.best !== S.game.streak.best || st.updated !== S.game.streak.updated) { S.game.streak = st; save('game'); }
  return st;
}

/* Tagesquests (Körpergewicht, selbst abhaken) – Menge steigt mit dem Rang */
const DAILY_POOL = {
  pushups: { title: 'Liegestütze', amount: 10, unit: 'reps', xp: 25, detail: n => `${n} Wiederholungen · gern in kleinen Sätzen` },
  pullups: { title: 'Klimmzüge', amount: 3, unit: 'reps', xp: 30, detail: n => `${n} Wiederholungen · Band oder Unterstützung ist okay` },
  squats: { title: 'Kniebeugen', amount: 15, unit: 'reps', xp: 25, detail: n => `${n} Wiederholungen mit dem eigenen Körpergewicht` },
  situps: { title: 'Sit-ups', amount: 15, unit: 'reps', xp: 25, detail: n => `${n} Wiederholungen · kontrolliert und ohne Schwung` },
  run: { title: 'Kurzstreckenlauf', amount: 1, unit: 'km', xp: 35, detail: n => `${n} km laufen oder locker joggen` },
  bike: { title: 'Fahrradfahren', amount: 3, unit: 'km', xp: 35, detail: n => `${n} km draußen oder auf dem Ergometer` }
};
/* Trainingsquests – werden aus den heute gespeicherten Einheiten berechnet */
const TRAIN_POOL = [
  { id: 'sets', icon: 'layers', xp: 30, title: 'Satz-Sammler', params: [12, 15, 18], desc: p => `Erledige heute ${p} Sätze im Training.`, value: d => d.sets },
  { id: 'volume', icon: 'trophy', xp: 40, title: 'Schwergewicht', params: [2500, 4000, 6000], desc: p => `Bewege heute insgesamt ${fmtN(p)} kg Trainingsvolumen.`, value: d => d.volume, fmt: v => fmtN(v) + ' kg' },
  { id: 'variety', icon: 'target', xp: 25, title: 'Abwechslung', params: [3, 4, 5], desc: p => `Trainiere heute ${p} verschiedene Übungsvarianten.`, value: d => d.exercises },
  { id: 'focus', icon: 'target', xp: 30, title: 'Fokus-Tag', params: ['ober', 'unter', 'core', 'arme'], target: () => 4, desc: p => `Erledige heute mindestens 4 Sätze mit Hauptfokus ${MUSCLE_FILTERS[p].label}.`, value: (d, p) => d.area[p] },
  { id: 'pr', icon: 'trophy', xp: 50, title: 'Neue Bestleistung', params: [1], desc: () => 'Übertriff heute dein bisher bestes geschätztes 1RM bei einer Übungsvariante.', value: d => d.prs },
  { id: 'long', icon: 'clock', xp: 25, title: 'Durchhalten', params: [35, 45, 60], desc: p => `Trainiere heute mindestens ${p} Minuten am Stück.`, value: d => d.minutes, fmt: v => v + ' Min.' }
];
const dayNumber = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
/** Critical Quest: höchstens ein Tag pro Woche (datumsbasiert, für alle Geräte gleich) */
function criticalSlot(key) {
  const wk = dayKey(startOfWeek(fromKey(key)));
  const h = hashStr('critical:' + wk);
  if (h % 10 >= 7) return -1;
  const dayIdx = (h >>> 4) % 7;
  return dayKey(addDays(fromKey(wk), dayIdx)) === key ? ((h >>> 8) % 2) : -1;
}
function questsFor(key) {
  const day = dayNumber(key);
  const ri = rankInfo(totalXP()).idx;
  const mult = Math.pow(1.1, ri);
  const crit = criticalSlot(key);
  const daily = ['pushups', ['pullups', 'squats', 'situps'][day % 3], day % 2 === 0 ? 'run' : 'bike'].map((id, i) => {
    const q = DAILY_POOL[id];
    const isCritical = i === crit && q.unit === 'reps';
    const m = mult * (isCritical ? 2 : 1);
    const amount = q.unit === 'km' ? Math.ceil(q.amount * m * 10) / 10 : Math.ceil(q.amount * m);
    return { id, kind: 'daily', icon: id, title: q.title, desc: q.detail(amount.toLocaleString('de-DE', { maximumFractionDigits: 1 })), xp: isCritical ? q.xp * 4 : q.xp, isCritical, done: true, manual: true };
  });
  const d = dayStats(key);
  const r = rng(hashStr('overdrive:' + key));
  const pool = [...TRAIN_POOL];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const tq = [{ id: 'train', icon: 'dumbbell', xp: 40, title: 'Einheit abschließen', params: [1], desc: () => 'Schließe heute ein Training ab und speichere es.', value: dd => dd.workouts }, pool[0]].map(q => {
    const p = q.params[Math.floor(r() * q.params.length)];
    const target = q.target ? q.target(p) : p;
    const value = q.value(d, p) || 0;
    return { id: 't_' + q.id, kind: 'training', icon: q.icon, title: q.title, desc: q.desc(p), xp: q.xp, target, value, done: value >= target, manual: false, fmt: q.fmt };
  });
  const all = daily.concat(tq);
  all.forEach(q => { q.key = `q:${key}:${q.id}`; q.claimed = !!S.game.ledger[q.key]; });
  return all;
}
const claimableCount = () => questsFor(todayKey()).filter(q => !q.manual && q.done && !q.claimed).length + (bossClaimable() ? 1 : 0);

/* =========================================================
   UI-Grundgerüst: Toast, Sheets, Bestätigung
   ========================================================= */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
const sheetStack = [];
function openSheet({ id, title, eyebrow, body, footer, dialog, onClose }) {
  const back = document.createElement('div');
  back.className = 'backdrop' + (dialog ? ' dialog' : '');
  const titleId = 'sh-' + uid();
  back.innerHTML = `<div class="sheet${footer ? ' has-f' : ''}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
    <div class="sheet-h"><div class="tt">${eyebrow ? `<p class="eyebrow" style="margin-bottom:6px">${esc(eyebrow)}</p>` : ''}<h2 id="${titleId}">${esc(title)}</h2></div>
      <button type="button" class="icon-btn" data-a="sheet-close" aria-label="Schließen">${ICON.x}</button></div>
    <div class="sheet-b"></div>${footer ? '<div class="sheet-f"></div>' : ''}</div>`;
  $('#sheets').appendChild(back);
  const sh = {
    id, el: back, body: $('.sheet-b', back), foot: $('.sheet-f', back), onClose, prevFocus: document.activeElement,
    set(html) { const st = this.body.scrollTop; this.body.innerHTML = html; this.body.scrollTop = st; },
    setFoot(html) { if (this.foot) this.foot.innerHTML = html; },
    setTitle(t) { $('h2', back).textContent = t; },
    close() { closeSheet(this); }
  };
  sh.set(body || ''); if (footer) sh.setFoot(footer);
  let downOnBack = false;
  back.addEventListener('pointerdown', e => { downOnBack = e.target === back; });
  back.addEventListener('click', e => { if (e.target === back && downOnBack) closeSheet(sh); });
  sheetStack.push(sh);
  document.body.classList.add('sheet-open');
  setTimeout(() => { const c = $('[data-a="sheet-close"]', back); if (c) c.focus({ preventScroll: true }); }, 30);
  return sh;
}
function closeSheet(sh) {
  const i = sheetStack.indexOf(sh || sheetStack[sheetStack.length - 1]);
  if (i < 0) return;
  const s = sheetStack[i]; sheetStack.splice(i, 1); s.el.remove();
  if (!sheetStack.length) document.body.classList.remove('sheet-open');
  if (s.onClose) s.onClose();
  if (s.prevFocus && document.contains(s.prevFocus)) { try { s.prevFocus.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
}
const findSheet = (id) => sheetStack.find(s => s.id === id);
function confirmDialog(text, okLabel, danger, title) {
  return new Promise(resolve => {
    let result = false;
    const sh = openSheet({
      title: title || 'Bitte bestätigen', dialog: true,
      body: `<p style="margin:0">${text}</p>`,
      footer: `<button class="btn ghost" data-a="sheet-close">Abbrechen</button><button class="btn ${danger ? 'accent' : 'primary'}" data-a="confirm-ok">${esc(okLabel || 'OK')}</button>`,
      onClose: () => resolve(result)
    });
    $('[data-a="confirm-ok"]', sh.el).addEventListener('click', e => { e.stopPropagation(); result = true; closeSheet(sh); });
  });
}
function promptDialog(title, label, value, okLabel) {
  return new Promise(resolve => {
    let result = null;
    const sh = openSheet({
      title, dialog: true,
      body: `<label class="field"><span>${esc(label)}</span><input class="input" id="promptInput" maxlength="60" value="${esc(value || '')}"></label>`,
      footer: `<button class="btn ghost" data-a="sheet-close">Abbrechen</button><button class="btn primary" data-a="prompt-ok">${esc(okLabel || 'Speichern')}</button>`,
      onClose: () => resolve(result)
    });
    const inp = $('#promptInput', sh.el);
    const ok = () => { const v = inp.value.trim(); if (!v) { inp.focus(); toast('Bitte einen Namen eingeben.'); return; } result = v; closeSheet(sh); };
    $('[data-a="prompt-ok"]', sh.el).addEventListener('click', e => { e.stopPropagation(); ok(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    setTimeout(() => inp.focus(), 60);
  });
}

/* =========================================================
   Navigation & Render
   ========================================================= */
const UI = {
  tab: 'home', homeTab: 'start', trainSeg: 'plans',
  libQuery: '', libGroup: '', libEquip: 'Alle', libSort: 'name', libShowHidden: false,
  mapView: 'front', mapFilter: 'alle', mapRange: 30, mapSel: null, progKey: null
};
function persistUI() { S.ui = { tab: UI.tab, homeTab: UI.homeTab, trainSeg: UI.trainSeg, mapView: UI.mapView, mapFilter: UI.mapFilter, mapRange: UI.mapRange, progKey: UI.progKey }; save('ui'); }

function setTab(tab, opts) {
  UI.tab = tab;
  ['home', 'train', 'quests'].forEach(t => {
    $('#view-' + t).hidden = t !== tab;
    const b = $('#tab-' + t);
    if (t === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  renderView();
  if (!(opts && opts.keepScroll)) window.scrollTo(0, 0);
  persistUI();
}
function renderView() {
  if (UI.tab === 'home') renderHome();
  else if (UI.tab === 'train') renderTrain();
  else renderQuests();
  renderChrome();
}
function renderChrome() {
  const xp = totalXP(); const ri = rankInfo(xp);
  $('#topRankImg').src = rankImg(ri.cur);
  $('#topRankName').textContent = ri.cur.name.toUpperCase();
  $('#topRankXp').textContent = `${fmtN(xp)} XP`;
  $('#topXpLine').style.width = (ri.pct * 100).toFixed(1) + '%';
  $('#rankShortcut').setAttribute('aria-label', `Rangübersicht öffnen – ${ri.cur.name}, ${fmtN(xp)} XP${ri.next ? `, noch ${fmtN(ri.toNext)} XP bis ${ri.next.rank}` : ''}`);
  const tt = $('#tab-train'); let d = $('.dotb', tt);
  if (S.active && !d) { d = document.createElement('i'); d.className = 'dotb'; d.setAttribute('aria-hidden', 'true'); tt.appendChild(d); }
  if (!S.active && d) d.remove();
  tt.setAttribute('aria-label', S.active ? 'Training – Einheit läuft' : 'Training');
  const tq = $('#tab-quests'); let dq = $('.dotb', tq); const cc = claimableCount();
  if (cc && !dq) { dq = document.createElement('i'); dq.className = 'dotb'; dq.setAttribute('aria-hidden', 'true'); tq.appendChild(dq); }
  if (!cc && dq) dq.remove();
  tq.setAttribute('aria-label', cc ? `Quests – ${cc} Belohnung bereit` : 'Quests');
  renderRestbar();
}
function pageHead(eyebrow, title, intro, kanji) {
  return `<div class="head">${kanji ? `<span class="kanji" aria-hidden="true">${kanji}</span>` : ''}<p class="eyebrow">${eyebrow}</p><h1 class="page-title">${title}</h1>${intro ? `<p class="page-intro">${intro}</p>` : ''}</div>`;
}
/* Anime-„System“-Meldung (Quest abgeschlossen, Rangaufstieg) */
let sysPopTimer = null;
function systemPop(title, sub, big) {
  let el = $('#syspop');
  if (!el) { el = document.createElement('div'); el.id = 'syspop'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.className = 'syspop' + (big ? ' big' : '');
  el.innerHTML = `<div class="syspop-win"><p class="syspop-k">[ SYSTEM ]</p><p class="syspop-t">${esc(title)}</p><p class="syspop-s">${esc(sub)}</p></div>`;
  void el.offsetWidth; el.classList.add('show');
  clearTimeout(sysPopTimer); sysPopTimer = setTimeout(() => el.classList.remove('show'), big ? 2600 : 1700);
}

/* ---------- Diagramme ---------- */
function lineChart(points, opt) {
  const W = 320, H = 150, L = 38, R = 10, T = 10, B = 22;
  if (!points.length) return '';
  const ys = points.map(p => p.y); let min = Math.min(...ys), max = Math.max(...ys);
  if (min === max) { min = min * 0.9; max = max * 1.1 || 1; }
  const padY = (max - min) * 0.12; min = Math.max(0, min - padY); max += padY;
  const x = i => points.length === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (points.length - 1);
  const y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const bestI = ys.indexOf(Math.max(...ys));
  let g = '<g class="grid axis">';
  for (let k = 0; k <= 3; k++) { const v = min + (max - min) * k / 3; const yy = y(v); g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 3}" text-anchor="end">${fmtN(v)}</text>`; }
  g += `<text x="${x(0)}" y="${H - 4}" text-anchor="${points.length === 1 ? 'middle' : 'start'}">${fmtDateShort(points[0].date)}</text>`;
  if (points.length > 1) g += `<text x="${x(points.length - 1)}" y="${H - 4}" text-anchor="end">${fmtDateShort(points[points.length - 1].date)}</text>`;
  g += '</g>';
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const area = points.length > 1 ? `<path class="area" d="${d} L${x(points.length - 1)},${H - B} L${x(0)},${H - B} Z"/>` : '';
  let pts = '';
  points.forEach((p, i) => {
    const tip = `${fmtDate(p.date)}: <b>${fmtW(p.y)} ${opt.unit}</b>${p.extra ? ' · ' + p.extra : ''}`;
    pts += `<circle class="pt${i === bestI ? ' best' : ''}" cx="${x(i)}" cy="${y(p.y)}" r="4.5"/><circle class="hit" cx="${x(i)}" cy="${y(p.y)}" r="14" data-tip="${esc(tip)}" tabindex="0" role="button" aria-label="${esc(tip.replace(/<[^>]+>/g, ''))}"/>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label)}"><defs><linearGradient id="gradArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fc8ff" stop-opacity=".28"/><stop offset="1" stop-color="#2fc8ff" stop-opacity="0"/></linearGradient></defs>${g}${area}<path class="line" d="${d}"/>${pts}</svg><div class="chart-tip" aria-live="polite">${opt.hint || 'Punkt antippen für Details.'}</div></div>`;
}
function barChart(points, opt) {
  const W = 320, H = 130, L = 38, R = 10, T = 10, B = 22;
  if (!points.length) return '';
  const max = Math.max(...points.map(p => p.y), 1) * 1.1;
  const n = points.length; const slot = (W - L - R) / n; const bw = Math.max(4, Math.min(28, slot - 2));
  const y = v => T + (1 - v / max) * (H - T - B);
  let g = '<g class="grid axis">';
  for (let k = 0; k <= 2; k++) { const v = max * k / 2; const yy = y(v); g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 3}" text-anchor="end">${v >= 10000 ? NF1.format(v / 1000) + 't' : fmtN(v)}</text>`; }
  g += `<text x="${L + slot / 2}" y="${H - 4}" text-anchor="${n === 1 ? 'middle' : 'start'}">${fmtDateShort(points[0].date)}</text>`;
  if (n > 1) g += `<text x="${W - R - slot / 2}" y="${H - 4}" text-anchor="end">${fmtDateShort(points[n - 1].date)}</text>`;
  g += '</g>';
  let bars = '';
  points.forEach((p, i) => {
    const cx = L + slot * i + slot / 2; const yy = y(p.y); const h = Math.max(2, H - B - yy);
    const tip = `${fmtDate(p.date)}: <b>${fmtVol(p.y)}</b>`;
    bars += `<rect class="bar" x="${cx - bw / 2}" y="${H - B - h}" width="${bw}" height="${h}" rx="3"/><rect class="hit" x="${cx - slot / 2}" y="${T}" width="${slot}" height="${H - T - B}" data-tip="${esc(tip)}" tabindex="0" role="button" aria-label="${esc(tip.replace(/<[^>]+>/g, ''))}"/>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label)}">${g}${bars}</svg><div class="chart-tip" aria-live="polite">Balken antippen für Details.</div></div>`;
}
function showTip(el) {
  const chart = el.closest('.chart'); if (!chart) return;
  $('.chart-tip', chart).innerHTML = el.dataset.tip;
  $$('.sel', chart).forEach(n => n.classList.remove('sel'));
  const prev = el.previousElementSibling; if (prev) prev.classList.add('sel');
}

/* ---------- Muskelkarte ---------- */
/** Trainingsintensität 0–4 relativ zum meisttrainierten Muskel */
function heatLevel(v, max) {
  if (!(v > 0) || !(max > 0)) return 0;
  const r = v / max; return r < 0.25 ? 1 : r < 0.5 ? 2 : r < 0.8 ? 3 : 4;
}

/* =========================================================
   Übersicht
   ========================================================= */
const MOTTOS = [
  'Jeder Satz zählt. Heute baust du an deinem besten Ich.',
  'Kontinuität schlägt Perfektion – bleib dran.',
  'Kleine Steigerungen, große Wirkung. Zünde den Overdrive.',
  'Technik zuerst, dann Gewicht.',
  'Der schwerste Teil ist der Anfang.',
  'Erholung ist auch Training – hör auf deinen Körper.',
  'Ein Prozent besser als gestern reicht.'
];
function greeting() {
  const h = new Date().getHours();
  const g = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht';
  return S.settings.name ? `${g}, ${esc(S.settings.name)}.` : `${g}.`;
}
function newPRCount() {
  let n = 0;
  trainedKeys().forEach(k => { const s = sessionsFor(k.key); if (s.length > 1) { const last = s[s.length - 1]; const before = Math.max(...s.slice(0, -1).map(x => x.best)); if (last.best > before && before > 0) n++; } });
  return n;
}
function renderHome() {
  const v = $('#view-home');
  const now = new Date();
  const tabs = [['start', 'Start'], ['progress', 'Fortschritt'], ['history', 'Verlauf']];
  let content = '';
  if (UI.homeTab === 'progress') content = `<div class="card" id="progressCard">${progressHTML()}</div>${trainedKeys().length ? `<div class="card" id="recordCard">${recordListHTML()}</div>` : ''}<div class="card" id="muscleCard">${muscleCardHTML()}</div>`;
  else if (UI.homeTab === 'history') content = historyHTML();
  else content = homeStartHTML();
  v.innerHTML = `<div class="head hero"><p class="eyebrow">${now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <span class="kanji" aria-hidden="true">突破</span><h1 class="hero-title">1% better<br>everyday<em>.</em></h1>
      <p class="page-intro">${greeting()} ${MOTTOS[hashStr(todayKey()) % MOTTOS.length]}</p></div>
    <nav class="switch sticky" role="tablist" aria-label="Übersichtsbereiche">${tabs.map(([k, l]) => `<button role="tab" data-a="home-tab" data-v="${k}" aria-selected="${UI.homeTab === k}">${l}</button>`).join('')}</nav>
    ${content}`;
}
function homeStartHTML() {
  const now = Date.now();
  const st = updateStreak();
  const latest = S.workouts[0];
  const monthCount = S.workouts.filter(w => { const d = new Date(w.end), n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); }).length;
  const vol7 = S.workouts.filter(w => w.end >= startOfDay(addDays(now, -6)).getTime()).reduce((s, w) => s + workoutVolume(w), 0);
  const thisWeek = S.workouts.filter(w => w.end >= startOfWeek(now).getTime()).length;
  let resume;
  if (S.active) {
    const a = S.active; const done = a.items.reduce((n, i) => n + i.sets.filter(s => s.done).length, 0);
    resume = `<section class="resume-card"><p class="eyebrow"><span class="live-dot"></span>Aktives Training</p>
      <h2 class="resume-title">${esc(a.name)}</h2><p class="resume-sub">Deine Einheit läuft bereits · ${done} Sätze erledigt</p>
      <div class="resume-bottom"><div class="resume-stats"><div><div class="stat-label">Übungen</div><div class="stat-value">${a.items.length}</div></div><div><div class="stat-label">Dauer</div><div class="stat-value" data-live="dur">${fmtDur((now - a.start) / 1000)}</div></div></div>
      <button class="btn primary" data-a="goto-workout">Training fortsetzen →</button></div></section>`;
  } else {
    resume = `<section class="resume-card"><p class="eyebrow">Weiter geht's</p>
      <h2 class="resume-title">${latest ? esc(latest.name) : 'Dein erstes Training'}</h2>
      <p class="resume-sub">${latest ? 'Zuletzt trainiert · ' + new Date(latest.end).toLocaleDateString('de-DE') : 'Starte mit einer Vorlage oder leg frei los'}</p>
      <div class="resume-bottom"><div class="resume-stats"><div><div class="stat-label">Einheiten</div><div class="stat-value">${S.workouts.length}</div></div><div><div class="stat-label">Diesen Monat</div><div class="stat-value">${monthCount}</div></div></div>
      <button class="btn primary" data-a="goto-plans">Training starten →</button></div></section>`;
  }
  const recent = S.workouts.slice(0, 3).map(workoutLi).join('');
  const prs = newPRCount();
  return `${resume}
    ${backupCardHTML()}
    <div class="section-heading"><h2>Diese Woche</h2></div>
    ${weekCardHTML()}
    ${calendarCardHTML()}
    <div class="metric-grid">
      <div class="metric"><div class="k">Diese Woche</div><div class="v">${thisWeek}<small>${thisWeek === 1 ? 'Einheit' : 'Einheiten'}</small></div><div class="f">MO–SO</div></div>
      <div class="metric"><div class="k">Volumen</div><div class="v">${fmtVol(vol7)}</div><div class="f">LETZTE 7 TAGE</div></div>
      <div class="metric hl"><div class="k">Serie</div><div class="v">${st.current}<small>${st.current === 1 ? 'Tag' : 'Tage'}</small></div><div class="f">BESTWERT ${st.best}</div></div>
      <div class="metric"><div class="k">Gesamt</div><div class="v">${S.workouts.length}<small>${S.workouts.length === 1 ? 'Einheit' : 'Einheiten'}</small></div><div class="f">SEIT START</div></div>
    </div>
    <div class="quick">
      <button data-a="home-tab" data-v="progress"><span>Dein Fortschritt</span><strong>${prs} neue ${prs === 1 ? 'Bestleistung' : 'Bestleistungen'}</strong></button>
      <button data-a="home-tab" data-v="history"><span>Letztes Training</span><strong>${latest ? esc(latest.name) : 'Noch keine Einheit'}</strong></button>
    </div>
    <div class="section-heading"><h2>Letzte Einheiten</h2>${S.workouts.length > 3 ? '<button class="linkbtn" data-a="home-tab" data-v="history">Alle</button>' : ''}</div>
    <div class="card">${recent ? `<div class="list">${recent}</div>` : emptyState('Noch keine Einheiten', 'Nach deinem ersten Training erscheint dein Verlauf hier.')}</div>`;
}
function weekCardHTML() {
  const today = new Date(); const start = startOfWeek(today);
  const doneDays = new Set(S.workouts.map(w => dayKey(w.end)));
  const n = S.workouts.filter(w => w.end >= start.getTime()).length;
  const days = WD.map((d, i) => {
    const dt = addDays(start, i); const k = dayKey(dt); const done = doneDays.has(k); const isToday = k === todayKey();
    return `<div aria-label="${dt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}${done ? ': trainiert' : ''}"><div class="day-name">${d.toUpperCase()}</div><div class="day-dot${done ? ' done' : isToday ? ' today' : ''}">${done ? '✓' : dt.getDate()}</div></div>`;
  }).join('');
  return `<div class="card"><div class="week-head"><strong>${today.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</strong><span>${S.workouts.length ? `${n} ${n === 1 ? 'EINHEIT' : 'EINHEITEN'} DIESE WOCHE` : 'DEIN START'}</span></div><div class="week-days">${days}</div></div>`;
}
function emptyState(title, text, btn) {
  return `<div class="empty"><img src="assets/kaizen-icon-192.png" alt=""><b>${esc(title)}</b><p>${esc(text)}</p>${btn || ''}</div>`;
}
function workoutLi(w) {
  const d = new Date(w.end);
  return `<button class="li" data-a="open-workout" data-id="${esc(w.id)}">
    <span class="ico">${pad(d.getDate())}.<br>${pad(d.getMonth() + 1)}.</span>
    <span class="meta"><b>${esc(w.name)}</b><span>${w.exercises.length} Übungen · ${workoutSets(w)} Sätze · ${fmtDurWords(w.duration)}</span></span>
    <span class="end"><b>${fmtVol(workoutVolume(w))}</b>VOLUMEN</span>${ICON.chev}</button>`;
}
function historyHTML() {
  if (!S.workouts.length) return `<div class="card">${emptyState('Noch kein Verlauf', 'Beendete Trainings werden hier mit Datum, Dauer, Übungen und Volumen gespeichert.', '<button class="btn primary" data-a="goto-plans">Training starten →</button>')}</div>`;
  const groups = {};
  S.workouts.forEach(w => { const k = new Date(w.end).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }); (groups[k] = groups[k] || []).push(w); });
  return `<div class="section-heading"><h2>Deine Einheiten</h2><span class="mono">${S.workouts.length} GESAMT</span></div>` +
    Object.entries(groups).map(([m, ws]) => `<div class="card"><div class="card-h"><h3>${esc(m)}</h3><span class="mono tiny muted">${ws.length} ${ws.length === 1 ? 'EINHEIT' : 'EINHEITEN'}</span></div><div class="list">${ws.map(workoutLi).join('')}</div></div>`).join('');
}
function progressHTML() {
  const keys = trainedKeys();
  if (!keys.length) return `<div class="card-h"><h2>Übungsfortschritt</h2></div>${emptyState('Noch keine Daten', 'Protokolliere Sätze mit Gewicht und Wiederholungen – hier siehst du dann Verlauf, geschätztes 1RM und Volumen je Variante.')}`;
  if (!UI.progKey || !keys.find(k => k.key === UI.progKey)) UI.progKey = keys[0].key;
  const ses = sessionsFor(UI.progKey).slice(-20);
  const best = Math.max(...ses.map(s => s.best)); const maxW = Math.max(...ses.map(s => s.maxW));
  const totalVol = ses.reduce((a, s) => a + s.vol, 0);
  const last = ses[ses.length - 1]; const first = ses[0];
  const delta = ses.length > 1 && first.best > 0 ? ((last.best - first.best) / first.best) * 100 : null;
  const opts = keys.map(k => `<option value="${esc(k.key)}"${k.key === UI.progKey ? ' selected' : ''}>${esc(k.label)}</option>`).join('');
  const hasWeight = best > 0;
  return `<div class="card-h"><h2>Übungsfortschritt</h2><span class="mono tiny muted">${keys.length} VARIANTEN</span></div>
    <label class="field"><span>Übung &amp; Variante</span><select class="input" data-ch="prog-key">${opts}</select></label>
    <div class="kv" style="margin-top:12px">
      <div><span>Bestes gesch. 1RM</span><b>${hasWeight ? fmtW(best) + ' kg' : '–'}</b></div>
      <div><span>Höchstes Gewicht</span><b>${hasWeight ? fmtW(maxW) + ' kg' : '–'}</b></div>
      <div><span>Einheiten</span><b>${ses.length}</b></div>
      <div><span>Entwicklung 1RM</span><b class="${delta > 0 ? 'blue' : ''}">${delta == null ? '–' : (delta > 0 ? '+' : '') + NF1.format(delta) + ' %'}</b></div>
    </div>
    ${hasWeight ? `<div class="chart-title">Geschätztes 1RM je Einheit (kg)</div>${lineChart(ses.map(s => ({ date: s.date, y: s.best, extra: s.bestSet ? `${fmtW(s.bestSet.w)} kg × ${s.bestSet.r}` : '' })), { unit: 'kg', label: 'Verlauf geschätztes 1RM' })}` : `<div class="chart-title">Wiederholungen je Einheit</div>${lineChart(ses.map(s => ({ date: s.date, y: s.reps })), { unit: 'Wdh.', label: 'Verlauf Wiederholungen' })}`}
    ${hasWeight ? `<div class="chart-title">Volumen je Einheit (kg × Wdh.)</div>${barChart(ses.map(s => ({ date: s.date, y: s.vol })), { label: 'Volumen je Einheit' })}` : ''}
    <p class="note">1RM = geschätztes Ein-Wiederholungs-Maximum nach der Epley-Formel (Gewicht × (1 + Wdh./30)). Bei hohen Wiederholungszahlen wird die Schätzung ungenauer. Gesamtvolumen dieser Variante: ${fmtVol(totalVol)}.</p>`;
}
function muscleCardHTML() {
  const { load, byMuscleEx } = muscleLoad(UI.mapRange);
  const fm = MUSCLE_FILTERS[UI.mapFilter].muscles.filter(m => m !== 'shoulders');
  const max = Math.max(0, ...fm.map(m => load[m]));
  const filters = Object.entries(MUSCLE_FILTERS).map(([k, f]) => `<button class="chip" data-a="map-filter" data-v="${k}" aria-pressed="${UI.mapFilter === k}">${f.label}</button>`).join('');
  let info = '<div class="muscle-info muted small">Tippe auf einen Muskel, um Details zu sehen.</div>';
  if (UI.mapSel && MUSCLES[UI.mapSel]) {
    const exs = Object.entries(byMuscleEx[UI.mapSel] || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
    info = `<div class="muscle-info" aria-live="polite"><b>${MUSCLES[UI.mapSel]}</b><div class="muted small">${fmtW(load[UI.mapSel])} gewichtete Sätze ${UI.mapRange === 0 ? 'insgesamt' : `in den letzten ${UI.mapRange} Tagen`}</div>
      ${exs.length ? `<div class="tags" style="margin-top:8px">${exs.map(([n, c]) => `<span class="tag">${esc(n)} · ${fmtW(c)}</span>`).join('')}</div>` : '<div class="small faint" style="margin-top:6px">In diesem Zeitraum noch nicht trainiert.</div>'}</div>`;
  }
  const ranked = fm.map(m => [m, load[m]]).sort((a, b) => b[1] - a[1] || MUSCLES[a[0]].localeCompare(MUSCLES[b[0]], 'de'));
  const trained = ranked.filter(r => r[1] > 0).length;
  const tiles = ranked.map(([m, n]) => muscleTile(m, { level: heatLevel(n, max), value: n > 0 ? `${fmtW(n)} ${n === 1 ? 'Satz' : 'Sätze'}` : 'nicht trainiert', selected: UI.mapSel === m, interactive: true })).join('');
  return `<div class="card-h"><h2>Trainierte Muskeln</h2>
      <select class="input" style="width:auto;min-height:40px;font-size:14px;padding:4px 32px 4px 12px" data-ch="map-range" aria-label="Zeitraum">
        <option value="7"${UI.mapRange === 7 ? ' selected' : ''}>7 Tage</option><option value="30"${UI.mapRange === 30 ? ' selected' : ''}>30 Tage</option><option value="0"${UI.mapRange === 0 ? ' selected' : ''}>Gesamt</option></select></div>
    <div class="label" style="margin-bottom:6px">Körperbereich</div>
    <div class="chips" role="group" aria-label="Körperbereich filtern">${filters}</div>
    <p class="small muted" style="margin:10px 0 0">${trained} von ${ranked.length} Muskeln trainiert · sortiert nach gewichteten Sätzen (Haupt 1 · unterstützend 0,5)</p>
    <div class="mgrid">${tiles}</div>
    <div class="legend" aria-hidden="true"><span class="lg-meter"><i class="on"></i><i></i><i></i><i></i></span>wenig<span class="lg-meter hot"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span>am meisten</div>
    ${info}`;
}

/* =========================================================
   Training
   ========================================================= */
function renderTrain() {
  const v = $('#view-train');
  if (UI.trainSeg === 'workout' && !S.active) UI.trainSeg = 'plans';
  const segs = S.active ? { workout: 'Aktiv', plans: 'Pläne', library: 'Übungen' } : { plans: 'Pläne', library: 'Übungen' };
  let body = '';
  if (UI.trainSeg === 'workout') body = activeWorkoutHTML();
  else if (UI.trainSeg === 'library') body = libraryHTML();
  else body = plansHTML();
  const head = UI.trainSeg === 'workout' ? pageHead('<span class="live-dot"></span>Einheit läuft', 'Training', '', '鍛錬') : pageHead('Dein Trainingsplan', 'Training', '', '鍛錬');
  v.innerHTML = `${head}<div class="switch red" role="tablist" aria-label="Trainingsbereiche">${Object.entries(segs).map(([k, l]) => `<button role="tab" data-a="train-seg" data-v="${k}" aria-selected="${UI.trainSeg === k}">${l}</button>`).join('')}</div>${body}`;
}
function plansHTML() {
  const recent = S.workouts.slice(0, 3).map(workoutLi).join('');
  return `<p class="page-intro" style="margin:-4px 2px 0">Wähle eine Vorlage oder starte frei.</p>
    ${S.active ? `<section class="resume-card"><p class="eyebrow"><span class="live-dot"></span>Aktives Training</p><h2 class="resume-title">${esc(S.active.name)}</h2><p class="resume-sub">Läuft seit <span data-live="dur">${fmtDur((Date.now() - S.active.start) / 1000)}</span></p><div class="resume-bottom"><button class="btn primary" data-a="goto-workout">Training fortsetzen →</button></div></section>`
      : `<section class="card plan-card"><p class="eyebrow">Dein Training</p><h2>1% better.</h2><p>Protokolliere Gewicht, Wiederholungen und persönliche Bestleistungen.</p><button class="btn primary" data-a="start-free">${ICON.play} Training starten</button></section>`}
    ${templatesHTML()}
    <div class="section-heading"><h2>Letzte Einheiten</h2>${S.workouts.length > 3 ? '<button class="linkbtn" data-a="goto-history">Alle</button>' : ''}</div>
    <div class="card">${recent ? `<div class="list">${recent}</div>` : '<p class="center muted" style="margin:10px 0">Deine abgeschlossenen Einheiten erscheinen hier.</p>'}</div>`;
}
function activeWorkoutHTML() {
  const a = S.active;
  const now = Date.now();
  const cards = a.items.map((it, idx) => exerciseCardHTML(it, idx, a.items.length)).join('');
  return `<div class="card">
      <div class="wo-head"><div class="grow"><label class="sr-only" for="woName">Name des Trainings</label><input id="woName" class="wo-name" data-in="wo-name" value="${esc(a.name)}" maxlength="60"></div>
        <div class="timer" data-live="dur" aria-label="Trainingsdauer">${fmtDur((now - a.start) / 1000)}</div></div>
      <div class="wo-sum" data-live="sum">${workoutSumHTML()}</div>
    </div>
    ${cards || `<div class="card">${emptyState('Noch keine Übungen', 'Füge deine erste Übung aus der Bibliothek hinzu.')}</div>`}
    <button class="btn primary block" data-a="add-exercise">${ICON.plus} Übung hinzufügen</button>
    <div class="btn-row">
      <button class="btn primary" data-a="finish-workout">${ICON.check} Training beenden</button>
      <button class="btn ghost" data-a="save-active-as-template">Als Vorlage speichern</button>
    </div>
    <button class="btn danger block" data-a="discard-workout">${ICON.trash} Training verwerfen</button>
    <p class="note center">Dein laufendes Training wird bei jeder Eingabe automatisch lokal gesichert und bleibt auch nach dem Neuladen erhalten.</p>`;
}
function workoutSumHTML() {
  const a = S.active; let sets = 0, vol = 0, open = 0;
  a.items.forEach(i => i.sets.forEach(s => { if (s.done) { sets++; const w = parseNum(s.w), r = parseNum(s.r); vol += (w > 0 ? w : 0) * (r > 0 ? r : 0); } else open++; }));
  return `<span><b>${a.items.length}</b> Übungen</span><span><b>${sets}</b> Sätze erledigt</span><span><b>${fmtVol(vol)}</b> Volumen</span>${open ? `<span>${open} offen</span>` : ''}`;
}
function exerciseCardHTML(it, idx, total) {
  const ex = getEx(it.exId); const inf = itemInfo(it.exId, it.variantId);
  const prev = prevSetsFor(it.exId, it.variantId);
  const varSel = ex && ex.variants.length > 1
    ? `<select class="input" data-ch="item-variant" data-uid="${it.uid}" aria-label="Variante für ${esc(inf.name)}">${ex.variants.map(v => `<option value="${esc(v.id)}"${v.id === it.variantId ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select>`
    : `<div class="small muted">${esc(inf.variantName)}</div>`;
  const rows = it.sets.map((s, si) => {
    const p = prev && prev.sets[si] ? prev.sets[si] : (prev ? prev.sets[prev.sets.length - 1] : null);
    const pTxt = p ? `${fmtW(p.w)}×${p.r}` : '–';
    return `<tr class="${s.done ? 'done' : ''}">
      <td class="n">${si + 1}</td>
      <td>${p ? `<button class="prev" data-a="use-prev" data-uid="${it.uid}" data-si="${si}" aria-label="Vorwert übernehmen: ${fmtW(p.w)} kg mal ${p.r}">${pTxt}</button>` : '<span class="faint small">–</span>'}</td>
      <td><input inputmode="decimal" enterkeyhint="next" data-in="set-w" data-uid="${it.uid}" data-si="${si}" value="${esc(s.w)}" placeholder="${p ? fmtW(p.w) : 'kg'}" aria-label="Gewicht Satz ${si + 1} in kg"></td>
      <td><input inputmode="numeric" enterkeyhint="done" data-in="set-r" data-uid="${it.uid}" data-si="${si}" value="${esc(s.r)}" placeholder="${p ? p.r : 'Wdh'}" aria-label="Wiederholungen Satz ${si + 1}"></td>
      <td><button class="okbtn" data-a="toggle-set" data-uid="${it.uid}" data-si="${si}" aria-pressed="${s.done}" aria-label="Satz ${si + 1} ${s.done ? 'erledigt – rückgängig' : 'als erledigt markieren'}">${ICON.check}</button></td></tr>`;
  }).join('');
  const prevHint = prev ? `Vorwerte vom ${fmtDateShort(prev.date)}: ${prev.sets.map(s => `${fmtW(s.w)}×${s.r}`).join(', ')}` : 'Noch keine Vorwerte für diese Variante.';
  return `<div class="card exc" id="ex-${it.uid}">
    <div class="exc-h"><div class="t"><button class="linkbtn" style="padding:0;min-height:0;color:var(--text);font-size:16px;font-weight:750;text-align:left" data-a="open-exercise" data-id="${esc(it.exId)}" data-vid="${esc(it.variantId)}">${esc(inf.name)}</button>${varSel}</div>
      <button class="mini-btn" data-a="item-up" data-uid="${it.uid}" aria-label="Nach oben verschieben"${idx === 0 ? ' disabled' : ''}>${ICON.up}</button>
      <button class="mini-btn" data-a="item-down" data-uid="${it.uid}" aria-label="Nach unten verschieben"${idx === total - 1 ? ' disabled' : ''}>${ICON.down}</button>
      <button class="mini-btn danger" data-a="item-remove" data-uid="${it.uid}" aria-label="Übung entfernen">${ICON.trash}</button></div>
    <div class="tags" style="margin-top:8px">${inf.primary.map(m => `<span class="tag p">${MUSCLES[m]}</span>`).join('')}${inf.secondary.map(m => `<span class="tag s">${MUSCLES[m]}</span>`).join('')}</div>
    <div class="prev-hint">${esc(prevHint)}</div>
    ${warmupHTML(it, idx)}
    ${progressionTipHTML(it, prev)}
    <table class="sets"><colgroup><col class="c-n"><col class="c-prev"><col><col><col class="c-ok"></colgroup>
      <thead><tr><th>Satz</th><th>Vorwert</th><th>kg</th><th>Wdh.</th><th><span class="sr-only">Erledigt</span>✓</th></tr></thead>
      <tbody>${rows}</tbody></table>
    <div class="set-actions"><button class="btn small ghost" data-a="add-set" data-uid="${it.uid}">${ICON.plus} Satz</button><button class="btn small ghost" data-a="remove-set" data-uid="${it.uid}"${it.sets.length ? '' : ' disabled'}>${ICON.minus} Satz</button></div>
  </div>`;
}
function findItem(uidv) { return S.active ? S.active.items.find(i => i.uid === uidv) : null; }
function newActive(name, templateId, items) {
  S.active = { id: uid(), name, start: Date.now(), templateId: templateId || null, items: items || [], rest: { dur: S.settings.restDefault, endAt: null, left: null } };
  save('active');
}
async function startWorkout(tpl) {
  if (S.active) {
    const ok = await confirmDialog('Es läuft bereits ein Training. Möchtest du es fortsetzen? Ein neues Training kann erst gestartet werden, wenn das aktuelle beendet oder verworfen wurde.', 'Fortsetzen', false, 'Training läuft');
    if (ok) { UI.trainSeg = 'workout'; setTab('train'); }
    return;
  }
  if (tpl) {
    const items = tpl.items.filter(i => getEx(i.exId)).map(i => {
      const prev = prevSetsFor(i.exId, getVariant(getEx(i.exId), i.variantId).id);
      return {
        uid: uid(), exId: i.exId, variantId: getVariant(getEx(i.exId), i.variantId).id,
        sets: Array.from({ length: i.sets }, (_, k) => ({ w: '', r: prev && prev.sets[k] ? '' : String(i.reps), done: false }))
      };
    });
    newActive(tpl.name, tpl.id, items);
  } else {
    newActive(`Training ${new Date().toLocaleDateString('de-DE', { weekday: 'long' })}`, null, []);
  }
  UI.trainSeg = 'workout'; setTab('train');
  toast('Training gestartet – viel Erfolg!');
}
function addItemToActive(exId, vid) {
  const prev = prevSetsFor(exId, vid);
  const n = prev ? Math.max(1, Math.min(prev.sets.length, 8)) : 3;
  S.active.items.push({ uid: uid(), exId, variantId: vid, sets: Array.from({ length: n }, () => ({ w: '', r: '', done: false })) });
  save('active');
}

/* ---------- Satzpausen-Timer ---------- */
function restLeft() {
  const r = S.active && S.active.rest; if (!r) return 0;
  if (r.endAt) return Math.max(0, Math.ceil((r.endAt - Date.now()) / 1000));
  if (r.left != null) return r.left;
  return r.dur;
}
function restState() { const r = S.active && S.active.rest; if (!r) return 'idle'; return r.endAt ? 'running' : r.left != null ? 'paused' : 'idle'; }
function ensureRest() { if (S.active && !S.active.rest) S.active.rest = { dur: S.settings.restDefault, endAt: null, left: null }; }
function restStart() { ensureRest(); const r = S.active.rest; const secs = r.left != null ? r.left : r.dur; r.endAt = Date.now() + secs * 1000; r.left = null; save('active'); renderRestbar(); }
function restPause() { const r = S.active.rest; if (!r.endAt) return; r.left = restLeft(); r.endAt = null; save('active'); renderRestbar(); }
function restStop() { const r = S.active.rest; r.endAt = null; r.left = null; save('active'); renderRestbar(); }
function restAdjust(d) {
  ensureRest(); const r = S.active.rest;
  if (r.endAt) r.endAt = Math.max(Date.now() + 1000, r.endAt + d * 1000);
  else if (r.left != null) r.left = clamp(r.left + d, 1, 900);
  else r.dur = clamp(r.dur + d, 10, 900);
  save('active'); renderRestbar();
}
let audioCtx = null;
function unlockAudio() { try { if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); } if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { /* ohne Ton */ } }
function beep() {
  if (!S.settings.sound || !audioCtx) return;
  try {
    [0, 0.25, 0.5].forEach(t => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.type = 'sine'; g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, audioCtx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.18);
      o.connect(g); g.connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.2);
    });
  } catch (e) { /* ohne Ton */ }
}
function restDone() {
  const r = S.active.rest; r.endAt = null; r.left = null; save('active');
  if (navigator.vibrate) { try { navigator.vibrate([200, 100, 200]); } catch (e) { /* egal */ } }
  beep(); toast('Pause vorbei – auf zum nächsten Satz!'); renderRestbar();
}
function renderRestbar() {
  const bar = $('#restbar');
  if (!S.active) { bar.hidden = true; document.body.classList.remove('has-restbar'); return; }
  ensureRest();
  bar.hidden = false; document.body.classList.add('has-restbar');
  const st = restState(); const left = restLeft(); const r = S.active.rest;
  const total = st === 'idle' ? r.dur : Math.max(left, r.lastTotal || r.dur);
  bar.className = 'restbar' + (st === 'running' ? ' running' : '') + (st === 'running' && left <= 5 ? ' ending' : '');
  const label = st === 'running' ? 'Pause läuft' : st === 'paused' ? 'Pausiert' : 'Satzpause';
  const sig = `${st}|${r.dur}|${S.settings.restDefault}`;
  if (bar.dataset.sig !== sig) {
    bar.dataset.sig = sig;
    bar.innerHTML = `<button class="rt" style="background:none;border:0;text-align:left;padding:0" data-a="open-rest-settings" aria-label="Pausen-Timer einstellen"><small>${label}</small><b data-live="rest" role="timer" aria-live="off">${fmtRest(left)}</b></button>
      <button class="mini-btn adj" data-a="rest-adj" data-v="-15" aria-label="15 Sekunden weniger">−15</button>
      ${st === 'running' ? `<button class="mini-btn go" data-a="rest-pause" aria-label="Pause-Timer anhalten">${ICON.pause}</button>` : `<button class="mini-btn go" data-a="rest-start" aria-label="${st === 'paused' ? 'Pause-Timer fortsetzen' : 'Pause-Timer starten'}">${ICON.play}</button>`}
      <button class="mini-btn adj" data-a="rest-adj" data-v="15" aria-label="15 Sekunden mehr">+15</button>
      <button class="mini-btn" data-a="rest-stop" aria-label="Pause-Timer beenden"${st === 'idle' ? ' disabled' : ''}>${ICON.stop}</button>
      <div class="prog" aria-hidden="true"><span></span></div>`;
  }
  const b = $('[data-live="rest"]', bar); if (b) b.textContent = fmtRest(left);
  const p = $('.prog span', bar); if (p) p.style.width = st === 'idle' ? '0%' : `${(100 - (left / (total || 1)) * 100).toFixed(1)}%`;
}

/* ---------- Training beenden ---------- */
function buildRecord() {
  const a = S.active; const end = Date.now();
  const exercises = a.items.map(it => {
    const inf = itemInfo(it.exId, it.variantId);
    const sets = it.sets.filter(s => s.done).map(s => ({ w: Math.max(0, parseNum(s.w) || 0), r: Math.max(0, Math.round(parseNum(s.r) || 0)) })).filter(s => s.r > 0);
    return { exId: it.exId, variantId: it.variantId, name: inf.name, variantName: inf.variantName, primary: inf.primary, secondary: inf.secondary, sets };
  }).filter(e => e.sets.length);
  return { id: a.id, name: a.name.trim() || 'Training', start: a.start, end, duration: Math.round((end - a.start) / 1000), templateId: a.templateId, exercises };
}
function finishWorkout() {
  const a = S.active; const rec = buildRecord();
  const open = a.items.reduce((n, i) => n + i.sets.filter(s => !s.done).length, 0);
  const sets = workoutSets(rec);
  const sh = openSheet({
    id: 'finish', title: 'Training beenden', dialog: true,
    body: sets ? `<div class="kv"><div><span>Dauer</span><b>${fmtDurWords(rec.duration)}</b></div><div><span>Volumen</span><b>${fmtVol(workoutVolume(rec))}</b></div><div><span>Übungen</span><b>${rec.exercises.length}</b></div><div><span>Sätze</span><b>${sets}</b></div></div>
        ${open ? `<p class="note box">${open} ${open === 1 ? 'Satz ist' : 'Sätze sind'} nicht abgehakt und ${open === 1 ? 'wird' : 'werden'} nicht gespeichert.</p>` : ''}`
      : `<p style="margin:0">Du hast noch keinen Satz mit Wiederholungen abgehakt. Markiere erledigte Sätze mit ✓, damit sie gespeichert werden.</p>`,
    footer: `<button class="btn ghost" data-a="sheet-close">Weiter trainieren</button><button class="btn primary" data-a="confirm-finish"${sets ? '' : ' disabled'}>Speichern</button>`
  });
  return sh;
}
function commitFinish() {
  const rec = buildRecord(); if (!workoutSets(rec)) return;
  S.workouts.unshift(rec); S.workouts.sort((a, b) => b.end - a.end); save('workouts');
  const sets = workoutSets(rec);
  S.active = null; save('active');
  updateStreak();
  closeSheet(findSheet('finish'));
  UI.trainSeg = 'plans'; renderView();
  const cq = claimableCount();
  setTimeout(checkTitles, 1200);
  openSheet({
    id: 'result', eyebrow: 'Mission Complete', title: 'See u starside, Guardian.', dialog: true,
    body: `<div class="center result-art"><img src="assets/kaizen-icon-192.png" alt="" style="width:88px;height:88px;margin:0 auto"><p class="muted" style="margin:8px 0 0">${esc(rec.name)} ist in deinem Verlauf gespeichert.</p></div>
      <div class="kv"><div><span>Dauer</span><b>${fmtDurWords(rec.duration)}</b></div><div><span>Volumen</span><b>${fmtVol(workoutVolume(rec))}</b></div><div><span>Übungen</span><b>${rec.exercises.length}</b></div><div><span>Sätze</span><b>${sets}</b></div></div>
      ${cq ? `<p class="note box">${cq} ${cq === 1 ? 'Trainingsquest ist' : 'Trainingsquests sind'} erfüllt – hol dir deine XP im Jägerprofil ab.</p>` : ''}
      ${bossClaimable() ? '<p class="note box">Der Wochenboss ist besiegt – hol dir deine XP im Jägerprofil ab.</p>' : ''}`,
    footer: `<button class="btn ghost" data-a="save-workout-as-template" data-id="${esc(rec.id)}">Als Vorlage</button><button class="btn primary" data-a="${cq ? 'goto-quests' : 'sheet-close'}">${cq ? 'Zu den Quests →' : 'Weiter →'}</button>`
  });
}
async function templateFromItems(defName, items) {
  const name = await promptDialog('Als Vorlage speichern', 'Name der Vorlage', defName, 'Speichern');
  if (!name) return;
  saveTemplate({ id: 't_' + uid(), name, desc: 'Eigene Vorlage', items });
  toast(`Vorlage „${name}“ gespeichert.`);
  if (UI.tab === 'train') renderView();
}

/* ---------- Verlauf ---------- */
function openWorkout(id) {
  const w = S.workouts.find(x => x.id === id); if (!w) return;
  const exs = w.exercises.map(e => {
    const best = Math.max(0, ...e.sets.map(s => e1rm(s.w, s.r)));
    return `<div class="edit-item"><div class="spread"><div class="grow"><b>${esc(e.name)}</b><div class="small muted">${esc(e.variantName)}</div></div>${best ? `<span class="tag">1RM ≈ ${fmtW(best)} kg</span>` : ''}</div>
      <div class="tags">${e.sets.map((s, i) => `<span class="tag">${i + 1}. ${fmtW(s.w)} kg × ${s.r}</span>`).join('')}</div></div>`;
  }).join('');
  openSheet({
    id: 'workout', title: w.name,
    body: `<div class="small muted">${fmtDate(w.end)} · ${fmtTime(w.start)}–${fmtTime(w.end)} Uhr</div>
      <div class="kv"><div><span>Dauer</span><b>${fmtDurWords(w.duration)}</b></div><div><span>Volumen</span><b>${fmtVol(workoutVolume(w))}</b></div><div><span>Übungen</span><b>${w.exercises.length}</b></div><div><span>Sätze</span><b>${workoutSets(w)}</b></div></div>
      <div class="stack">${exs}</div>`,
    footer: `<button class="btn danger" data-a="delete-workout" data-id="${esc(w.id)}">${ICON.trash} Löschen</button><button class="btn primary" data-a="save-workout-as-template" data-id="${esc(w.id)}">Als Vorlage</button>`
  });
}

/* ---------- Vorlagen ---------- */
function templatesHTML() {
  const list = allTemplates();
  const hiddenCount = S.hiddenTpl.filter(id => getTpl(id)).length;
  const rows = list.map(t => {
    const names = t.items.map(i => itemInfo(i.exId, i.variantId).name).join(' · ');
    return `<div class="tpl-row">
      <button class="meta" data-a="edit-template" data-id="${esc(t.id)}" aria-label="Vorlage ${esc(t.name)} ansehen und bearbeiten"><b>${esc(t.name)} ${t.builtin ? '' : '<span class="badge own">Eigene</span>'}</b><span>${esc(t.desc || `${t.items.length} Übungen`)}</span><span class="faint">${esc(names)}</span></button>
      <button class="mini-btn danger" data-a="delete-template" data-id="${esc(t.id)}" aria-label="Vorlage ${esc(t.name)} ${t.builtin ? 'ausblenden' : 'löschen'}">${ICON.x}</button>
      <button class="go-btn" data-a="start-template" data-id="${esc(t.id)}" aria-label="Vorlage ${esc(t.name)} starten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
  }).join('');
  return `<div class="section-heading"><h2>Vorlagen</h2><button class="linkbtn" data-a="new-template">+ Eigene Vorlage</button></div>
    <div class="tpl-list">${rows || `<div class="card">${emptyState('Keine Vorlagen', 'Erstelle eine eigene Vorlage oder stelle die Beispielvorlagen wieder her.')}</div>`}</div>
    ${hiddenCount ? `<button class="btn ghost block" data-a="restore-templates">${ICON.eye} ${hiddenCount} ausgeblendete ${hiddenCount === 1 ? 'Vorlage' : 'Vorlagen'} wiederherstellen</button>` : ''}`;
}
let tplDraft = null;
function openTemplateEditor(tpl) {
  tplDraft = tpl ? deep({ id: tpl.id, name: tpl.name, desc: tpl.desc, items: tpl.items, builtin: tpl.builtin, modified: tpl.modified }) : { id: 't_' + uid(), name: '', desc: '', items: [], isNew: true };
  openSheet({
    id: 'tpl-edit', title: tplDraft.isNew ? 'Neue Vorlage' : 'Vorlage bearbeiten', body: tplEditorHTML(),
    footer: `<button class="btn ghost" data-a="sheet-close">Abbrechen</button><button class="btn primary" data-a="tpl-save">Speichern</button>`
  });
}
function tplEditorHTML() {
  const d = tplDraft;
  const items = d.items.map((it, i) => {
    const ex = getEx(it.exId); const inf = itemInfo(it.exId, it.variantId);
    const vsel = ex ? `<select class="input" data-ch="tpl-variant" data-i="${i}" aria-label="Variante">${ex.variants.map(v => `<option value="${esc(v.id)}"${v.id === it.variantId ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : `<div class="small muted">${esc(inf.variantName)} (nicht mehr in der Bibliothek)</div>`;
    return `<div class="edit-item"><div class="row"><b class="grow ellipsis">${i + 1}. ${esc(inf.name)}</b>
      <button class="mini-btn" data-a="tpl-up" data-i="${i}" aria-label="Nach oben"${i === 0 ? ' disabled' : ''}>${ICON.up}</button>
      <button class="mini-btn" data-a="tpl-down" data-i="${i}" aria-label="Nach unten"${i === d.items.length - 1 ? ' disabled' : ''}>${ICON.down}</button>
      <button class="mini-btn danger" data-a="tpl-remove" data-i="${i}" aria-label="Entfernen">${ICON.trash}</button></div>
      ${vsel}
      <div class="num-pair"><label class="field"><span>Sätze</span><input class="input" inputmode="numeric" data-in="tpl-sets" data-i="${i}" value="${it.sets}"></label><label class="field"><span>Wiederholungen</span><input class="input" inputmode="numeric" data-in="tpl-reps" data-i="${i}" value="${it.reps}"></label></div></div>`;
  }).join('');
  return `<label class="field"><span>Name</span><input class="input" data-in="tpl-name" value="${esc(d.name)}" maxlength="50" placeholder="z. B. Push-Tag"></label>
    <label class="field"><span>Beschreibung (optional)</span><input class="input" data-in="tpl-desc" value="${esc(d.desc)}" maxlength="80" placeholder="z. B. Brust, Schultern, Trizeps"></label>
    <div class="label">Übungen &amp; Reihenfolge</div>
    <div class="stack">${items || '<p class="small muted" style="margin:0">Noch keine Übungen – füge welche hinzu.</p>'}</div>
    <button class="btn ghost block" data-a="tpl-add">${ICON.plus} Übung hinzufügen</button>
    ${d.builtin && d.modified ? `<button class="btn danger block" data-a="tpl-reset">Auf Beispiel zurücksetzen</button>` : ''}`;
}

/* ---------- Übungsbibliothek ---------- */
function filteredLibrary() {
  const q = UI.libQuery.trim().toLowerCase();
  let list = allExercises(UI.libShowHidden).filter(e =>
    (UI.libGroup === 'Alle' || e.group === UI.libGroup) &&
    (UI.libEquip === 'Alle' || EQUIPMENT_FILTERS[UI.libEquip].some(k => e.equipment.toLowerCase().includes(k))) &&
    (!q || [e.name, e.group, e.equipment, ...e.variants.map(v => v.name), ...e.variants.flatMap(v => v.primary.map(m => MUSCLES[m]))].join(' ').toLowerCase().includes(q)));
  const by = UI.libSort;
  list.sort((a, b) => by === 'group' ? (GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.name.localeCompare(b.name, 'de'))
    : by === 'equipment' ? (a.equipment.localeCompare(b.equipment, 'de') || a.name.localeCompare(b.name, 'de'))
    : a.name.localeCompare(b.name, 'de'));
  return list;
}
function exLi(e, action) {
  const hidden = S.hiddenEx.includes(e.id);
  const badge = e.custom ? '<span class="badge own">Eigene</span>' : hidden ? '<span class="badge">Ausgeblendet</span>' : e.modified ? '<span class="badge">Angepasst</span>' : '';
  return `<button class="li ex-li" data-a="${action}" data-id="${esc(e.id)}"><span class="ico${e.custom ? ' red' : ''}">${esc(e.group.slice(0, 4))}</span>
    <span class="meta"><b>${esc(e.name)}</b><span>${esc(e.group)} · ${esc(e.equipment)} · ${e.variants.length} ${e.variants.length === 1 ? 'Variante' : 'Varianten'}</span></span>${badge}${ICON.chev}</button>`;
}
function libraryControlsHTML(prefix) {
  return `<div class="search">${ICON.search}<input class="input" type="search" data-in="${prefix}-q" value="${esc(prefix === 'lib' ? UI.libQuery : pickerState.q)}" placeholder="Übung, Variante oder Muskel suchen" aria-label="Übungen durchsuchen"></div>
    <div class="chips" role="group" aria-label="Nach Muskelgruppe filtern">${['Alle', ...GROUPS].map(g => `<button class="chip" data-a="${prefix}-group" data-v="${g}" aria-pressed="${(prefix === 'lib' ? UI.libGroup : pickerState.group) === g}">${g}</button>`).join('')}</div>`;
}
const GROUP_ART = { 'Rücken': 'torso-lats', 'Brust': 'torso-chest', 'Schultern': 'torso-shoulders', 'Beine': 'lower-quads', 'Arme': 'arm-biceps', 'Core': 'torso-abs' };
const libPicked = () => !!(UI.libGroup || UI.libQuery.trim());
function libGroupPickerHTML() {
  const all = allExercises(UI.libShowHidden);
  return `<div class="card-h"><h2>Muskelgruppe wählen</h2><span class="small muted">${all.length} Übungen</span></div>
    <div class="grp-grid">${GROUPS.map(g => `<button class="mtile grp-tile" data-a="lib-group" data-v="${g}"><span class="mtile-art"><img src="assets/muscles/${GROUP_ART[g]}.webp" alt="" loading="lazy" decoding="async"></span><span class="mtile-name">${g}</span><span class="mtile-val">${all.filter(e => e.group === g).length} Übungen</span></button>`).join('')}</div>
    <button class="btn ghost block" data-a="lib-group" data-v="Alle" style="margin-top:10px">Alle Übungen anzeigen</button>`;
}
function libListCardHTML() {
  if (!libPicked()) return libGroupPickerHTML();
  const list = filteredLibrary();
  return `<div class="card-h"><h2>${UI.libGroup && UI.libGroup !== 'Alle' ? esc(UI.libGroup) : 'Übungen'}</h2><span class="small muted">${list.length} Treffer</span></div>
    ${list.length ? `<div class="list" id="libList">${list.map(e => exLi(e, 'open-exercise')).join('')}</div>` : emptyState('Keine Treffer', 'Passe Suche oder Filter an.')}`;
}
function libraryHTML() {
  const hiddenCount = S.hiddenEx.length;
  return `<div class="card stack">
      ${libraryControlsHTML('lib')}
      <div class="num-pair">
        <label class="field"><span>Equipment</span><select class="input" data-ch="lib-equip">${['Alle', ...EQUIPMENT].map(q => `<option${UI.libEquip === q ? ' selected' : ''}>${q}</option>`).join('')}</select></label>
        <label class="field"><span>Sortierung</span><select class="input" data-ch="lib-sort"><option value="name"${UI.libSort === 'name' ? ' selected' : ''}>Name A–Z</option><option value="group"${UI.libSort === 'group' ? ' selected' : ''}>Muskelgruppe</option><option value="equipment"${UI.libSort === 'equipment' ? ' selected' : ''}>Equipment</option></select></label>
      </div>
      ${hiddenCount ? `<label class="check"><input type="checkbox" data-ch="lib-hidden"${UI.libShowHidden ? ' checked' : ''}> Ausgeblendete Übungen anzeigen (${hiddenCount})</label>` : ''}
    </div>
    <button class="btn primary block" data-a="new-exercise">${ICON.plus} Eigene Übung erstellen</button>
    <div class="card" id="libCard">${libListCardHTML()}</div>
    <p class="note">Die Hinweise sind allgemeine Coaching-Tipps und ersetzen keine individuelle Beratung durch Trainer:innen, Ärzt:innen oder Physiotherapeut:innen. Bei Schmerzen die Übung abbrechen.</p>`;
}
function updateLibraryList() {
  const card = $('#libCard');
  if (!card) return renderView();
  card.innerHTML = libListCardHTML();
}

/* Übungsdetails */
let detailState = null;
function openExercise(id, vid) {
  const ex = getEx(id); if (!ex) { toast('Diese Übung ist nicht mehr in der Bibliothek.'); return; }
  detailState = { id, vid: getVariant(ex, vid).id };
  openSheet({ id: 'ex-detail', title: ex.name, body: exDetailHTML(), footer: exDetailFooter() });
}
function exDetailFooter() {
  return S.active ? `<button class="btn primary" data-a="detail-add">${ICON.plus} Zum Training hinzufügen</button>` : `<button class="btn primary" data-a="detail-start">${ICON.play} Training mit dieser Übung starten</button>`;
}
function exDetailHTML() {
  const ex = getEx(detailState.id); const v = getVariant(ex, detailState.vid);
  const hidden = S.hiddenEx.includes(ex.id);
  const ses = sessionsFor(exKey(ex.id, v.id));
  const best = ses.length ? Math.max(...ses.map(s => s.best)) : 0;
  const last = ses[ses.length - 1];
  return `<div class="tags"><span class="tag">${esc(ex.group)}</span><span class="tag">${esc(ex.equipment)}</span>${ex.custom ? '<span class="badge own">Eigene</span>' : ex.modified ? '<span class="badge">Angepasst</span>' : ''}${hidden ? '<span class="badge">Ausgeblendet</span>' : ''}</div>
    ${ex.tips ? `<p class="note box" style="margin:0">${esc(ex.tips)}</p>` : ''}
    <div class="label">Fokus- &amp; Ausführungsvarianten · ${ex.variants.length}</div>
    <div class="chips wrap" role="radiogroup" aria-label="Variante wählen">${ex.variants.map(x => `<button class="chip" role="radio" data-a="detail-variant" data-v="${esc(x.id)}" aria-pressed="${x.id === v.id}" aria-checked="${x.id === v.id}">${esc(x.name)}</button>`).join('')}</div>
    <div class="card flat">
      <p class="eyebrow">Gewählte Variante</p><h3 style="margin-top:4px">${esc(v.name)}</h3>
      ${v.muscles ? `<p class="small" style="margin:4px 0 0">${esc(v.muscles)}</p>` : ''}
      ${v.hint ? `<p class="small muted" style="margin:8px 0 10px"><b class="blue">Ausführung:</b> ${esc(v.hint)}</p>` : ''}
      <div class="mgrid detail">${v.primary.map(m => muscleTile(m, { role: 'p' })).join('')}${v.secondary.map(m => muscleTile(m, { role: 's' })).join('')}</div>
    </div>
    <div class="label">Dein Fortschritt mit dieser Variante</div>
    ${ses.length ? `<div class="kv"><div><span>Einheiten</span><b>${ses.length}</b></div><div><span>Bestes gesch. 1RM</span><b>${best ? fmtW(best) + ' kg' : '–'}</b></div><div><span>Zuletzt</span><b>${fmtDateShort(last.date)}</b></div><div><span>Letzte Sätze</span><b class="small">${last.sets.map(s => `${fmtW(s.w)}×${s.r}`).join(', ')}</b></div></div>
      ${ses.length > 1 && best ? lineChart(ses.slice(-15).map(s => ({ date: s.date, y: s.best })), { unit: 'kg', label: 'Verlauf geschätztes 1RM' }) : ''}` : '<p class="small muted" style="margin:0">Noch nicht protokolliert. Der Fortschritt wird je Variante getrennt erfasst.</p>'}
    ${recordsDetailHTML(exKey(ex.id, v.id))}
    <p class="note">Muskelzuordnung und Hinweise sind vereinfachte, allgemeine Angaben. Die tatsächliche Beanspruchung hängt u. a. von Technik, Anatomie und Ausführung ab.</p>
    <div class="btn-row"><button class="btn ghost small" data-a="edit-exercise">${ICON.edit} Bearbeiten</button>
      ${ex.custom ? `<button class="btn danger small" data-a="delete-exercise">${ICON.trash} Löschen</button>` : hidden ? `<button class="btn ghost small" data-a="unhide-exercise">${ICON.eye} Einblenden</button>` : `<button class="btn ghost small" data-a="hide-exercise">${ICON.eyeOff} Ausblenden</button>`}</div>`;
}

/* Übungseditor */
let exDraft = null;
function openExerciseEditor(ex) {
  exDraft = ex ? deep({ id: ex.id, name: ex.name, group: ex.group, equipment: ex.equipment, tips: ex.tips, variants: ex.variants, custom: !!ex.custom, builtin: !!ex.builtin, modified: !!ex.modified })
    : { id: 'c_' + uid(), name: '', group: 'Brust', equipment: 'Kurzhanteln', tips: '', variants: [{ id: 'v_' + uid(), name: 'Standard', primary: [], secondary: [], hint: '', muscles: '', addActive: !!S.active }], custom: true, isNew: true };
  openSheet({
    id: 'ex-edit', title: exDraft.isNew ? 'Eigene Übung' : 'Übung bearbeiten', body: exEditorHTML(),
    footer: `<button class="btn ghost" data-a="sheet-close">Abbrechen</button><button class="btn primary" data-a="ex-save">Speichern</button>`
  });
}
function exEditorHTML() {
  const d = exDraft;
  const vars = d.variants.map((v, i) => `<div class="edit-item">
      <div class="row"><b class="grow">Variante ${i + 1}</b><button class="mini-btn danger" data-a="ex-var-remove" data-i="${i}" aria-label="Variante entfernen"${d.variants.length < 2 ? ' disabled' : ''}>${ICON.trash}</button></div>
      <label class="field"><span>Name der Variante</span><input class="input" data-in="ex-var-name" data-i="${i}" value="${esc(v.name)}" maxlength="40" placeholder="z. B. Enger Griff"></label>
      <div class="label">Muskeln <span class="faint">(1× tippen = Hauptmuskel, 2× = unterstützend, 3× = entfernen)</span></div>
      <div class="musclepick">${Object.entries(MUSCLES).map(([m, l]) => { const st = v.primary.includes(m) ? 'p' : v.secondary.includes(m) ? 's' : ''; return `<button class="chip${st === 'p' ? ' red-on' : ''}" data-a="ex-var-muscle" data-i="${i}" data-m="${m}" aria-pressed="${!!st}" style="${st === 's' ? 'background:var(--blue-soft);border-color:var(--blue);color:#fff' : ''}" aria-label="${l}: ${st === 'p' ? 'Hauptmuskel' : st === 's' ? 'unterstützend' : 'nicht beteiligt'}">${l}</button>`; }).join('')}</div>
      <label class="field"><span>Ausführungshinweis</span><textarea class="input" data-in="ex-var-hint" data-i="${i}" maxlength="240" placeholder="Kurzer, allgemeiner Hinweis">${esc(v.hint)}</textarea></label>
    </div>`).join('');
  return `<label class="field"><span>Name</span><input class="input" data-in="ex-name" value="${esc(d.name)}" maxlength="50" placeholder="z. B. Kabel-Crossover"></label>
    <div class="num-pair">
      <label class="field"><span>Muskelgruppe</span><select class="input" data-ch="ex-group">${GROUPS.map(g => `<option${d.group === g ? ' selected' : ''}>${g}</option>`).join('')}</select></label>
      <label class="field"><span>Equipment</span><input class="input" data-in="ex-equip" list="equipList" value="${esc(d.equipment)}" maxlength="80" placeholder="z. B. Kabelzug · Seil"><datalist id="equipList">${EQUIPMENT_FREE.map(q => `<option value="${q}">`).join('')}</datalist></label>
    </div>
    <label class="field"><span>Coaching-Hinweise</span><textarea class="input" data-in="ex-tips" maxlength="300" placeholder="Allgemeine Tipps zur Ausführung">${esc(d.tips)}</textarea></label>
    <div class="label">Fokus- &amp; Ausführungsvarianten</div>
    <div class="stack">${vars}</div>
    <button class="btn ghost block" data-a="ex-var-add">${ICON.plus} Variante hinzufügen</button>
    ${d.builtin && d.modified ? '<button class="btn danger block" data-a="ex-reset">Auf Standard zurücksetzen</button>' : ''}
    ${S.active ? `<div class="label">Zum laufenden Training hinzufügen</div>
    <div class="stack">${d.variants.map((v, i) => `<label class="check"><input type="checkbox" data-ch="ex-var-add-active" data-i="${i}"${v.addActive ? ' checked' : ''}> ${esc(v.name.trim() || 'Variante ' + (i + 1))}</label>`).join('')}</div>` : ''}
    <p class="note">Bereits gespeicherte Trainings behalten ihre damaligen Namen und Muskelzuordnungen.</p>`;
}

/* Übungsauswahl (Picker) */
let pickerState = { q: '', group: 'Alle', open: null, onPick: null };
function openPicker(onPick, title) {
  pickerState = { q: '', group: 'Alle', open: null, onPick };
  openSheet({ id: 'picker', title: title || 'Übung hinzufügen', body: pickerHTML() });
}
function pickerListHTML() {
  const q = pickerState.q.trim().toLowerCase();
  const list = allExercises(false).filter(e => (pickerState.group === 'Alle' || e.group === pickerState.group) &&
    (!q || [e.name, e.group, e.equipment, ...e.variants.map(v => v.name)].join(' ').toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  if (!list.length) return emptyState('Keine Treffer', 'Passe die Suche an oder erstelle eine eigene Übung in der Bibliothek.');
  return `<div class="list">${list.map(e => {
    const open = pickerState.open === e.id;
    return `<div class="picker-item${open ? ' open' : ''}">${exLi(e, 'pick-ex').replace('class="li ex-li"', `class="li ex-li" aria-expanded="${open}"`)}
      ${open ? `<div class="var-list" role="group" aria-label="Variante wählen">${e.variants.map(v => `<button class="var-btn" data-a="pick-var" data-id="${esc(e.id)}" data-v="${esc(v.id)}"><span><b>${esc(v.name)}</b><span>${esc(v.muscles || v.primary.map(m => MUSCLES[m]).join(' · ') || 'Keine Muskeln hinterlegt')}</span></span>${ICON.plus}</button>`).join('')}</div>` : ''}</div>`;
  }).join('')}</div>`;
}
function pickerHTML() {
  return `${libraryControlsHTML('pick')}<p class="small muted" style="margin:0">Übung antippen und anschließend die gewünschte Variante wählen.</p><div id="pickList">${pickerListHTML()}</div>`;
}

/* =========================================================
   Quests & Ränge (Jägerprofil)
   ========================================================= */
const FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#2fc8ff" d="M13.1 2.1c.7 3.5-1.2 5.2-2.9 7.1-.5-1.1-.7-2.3-.5-3.5C7.1 8.3 5.5 10.9 5.5 14a6.5 6.5 0 0 0 13 0c0-3.3-1.7-5.5-3.7-8.1.1 2.3-.7 3.5-1.8 4.5.2-2.7.8-5.2.1-8.3Z"/><path fill="#ff3d8b" d="M13.4 11.1c.2 1.7-.5 2.8-1.5 3.8-.6-.5-.9-1.1-1-1.9-1.2 1.1-1.8 2.2-1.8 3.5a2.9 2.9 0 0 0 5.8 0c0-1.7-.7-3.1-1.5-5.4Z"/><path fill="#b8f4ff" d="M7.1 12.8c-.7 1.6-.5 3.2.4 4.4.3-1.8 1-2.8 2-3.8-.8.1-1.6-.1-2.4-.6Z"/></svg>';
function questHTML(q) {
  const icon = q.kind === 'daily' ? `<div class="quest-icon pic"><img src="assets/quests/${q.icon}.webp" alt="" loading="lazy" decoding="async"></div>` : `<div class="quest-icon sv">${ICON[q.icon] || ICON.target}</div>`;
  const type = q.kind === 'daily' ? (q.isCritical ? 'CRITICAL QUEST' : 'TAGESQUEST') : 'TRAININGSQUEST';
  let progress = '';
  if (!q.manual) {
    const pct = clamp(q.value / q.target, 0, 1); const f = q.fmt || fmtN;
    progress = `<div class="quest-progress"><div class="xp-track" role="progressbar" aria-label="Fortschritt ${esc(q.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}"><div class="xp-fill" style="width:${(pct * 100).toFixed(0)}%"></div></div><span>${f(Math.min(q.value, q.target))} / ${f(q.target)}</span></div>`;
  }
  let btn;
  if (q.claimed) btn = `<button class="quest-action undo" data-a="quest-undo" data-k="${esc(q.key)}" aria-label="${esc(q.title)} als nicht erledigt markieren">Rückgängig ↶</button>`;
  else if (q.manual) btn = `<button class="quest-action" data-a="quest-claim" data-k="${esc(q.key)}">Abschließen</button>`;
  else btn = `<button class="quest-action${q.done ? ' claim' : ''}" data-a="quest-claim" data-k="${esc(q.key)}"${q.done ? '' : ' disabled'}>${q.done ? 'XP abholen' : 'Wird mit deinem Training erfüllt'}</button>`;
  return `<article class="quest-card${q.claimed ? ' completed' : ''}${q.isCritical ? ' critical' : ''}">${icon}
    <div class="quest-copy"><span class="quest-type">${type}</span><h3>${esc(q.title)}</h3><p>${esc(q.desc)}</p></div>
    <div class="quest-reward">+${q.xp} XP${q.isCritical ? ' · CRITICAL' : ''}</div>${progress}${btn}</article>`;
}
function renderQuests() {
  const v = $('#view-quests');
  const xp = totalXP(); const ri = rankInfo(xp); const st = updateStreak();
  const qs = questsFor(todayKey());
  const daily = qs.filter(q => q.kind === 'daily'), training = qs.filter(q => q.kind === 'training');
  const doneCount = qs.filter(q => q.claimed).length;
  const log = Object.entries(S.game.ledger).filter(([, e]) => e.xp > 0).sort((a, b) => b[1].t - a[1].t).slice(0, 6);
  v.innerHTML = `${pageHead('Dein persönliches System', 'Jägerprofil', 'ARISE.', '覚醒')}
    <section class="system-hero">
      <div class="system-hero-head"><div><p class="system-kicker">RANG ${ri.cur.rank} · ${ri.level}/${RANKS.length}</p><h2>Rang ${ri.cur.rank}</h2>${equippedTitle() ? `<p class="system-title">「${esc(equippedTitle())}」</p>` : ''}
        <p class="system-next">${ri.next ? `Noch ${fmtN(ri.toNext)} XP bis ${ri.next.rank}` : 'Höchster Rang erreicht'}</p></div>
        <button type="button" class="system-rank" data-a="open-ranks" aria-label="Rangübersicht öffnen"><img src="${rankImg(ri.cur)}" alt=""><i aria-hidden="true">↗</i></button></div>
      <div class="xp-track" role="progressbar" aria-label="Fortschritt zum nächsten Rang" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ri.pct * 100)}"><div class="xp-fill" style="width:${(ri.pct * 100).toFixed(1)}%"></div></div>
      <div class="xp-meta"><span>${fmtN(xp)} / ${ri.next ? fmtN(ri.next.xp) : 'MAX'} XP</span><span>${ri.next ? `Noch ${fmtN(ri.toNext)} XP` : 'Höchster Rang'}</span></div>
    </section>
    <div class="system-stats">
      <div class="system-stat"><span>${FLAME_SVG}</span><div><strong>${st.current}</strong><small>TAGE SERIE</small></div></div>
      <div class="system-stat"><span>✓</span><div><strong>${doneCount} / ${qs.length}</strong><small>HEUTE ERLEDIGT</small></div></div>
    </div>
    <div class="section-heading"><h2>Wochenboss</h2><span class="mono">NEU JEDEN MONTAG</span></div>
    ${bossCardHTML()}
    <div class="section-heading"><h2>Tägliche Quests</h2><span class="mono">NEU AB MITTERNACHT</span></div>
    <div class="quest-list">${daily.map(questHTML).join('')}</div>
    <div class="section-heading"><h2>Trainingsquests</h2><span class="mono">AUS DEINEN EINHEITEN</span></div>
    <div class="quest-list">${training.map(questHTML).join('')}</div>
    <p class="note">Tagesquests hakst du selbst ab, Trainingsquests werden aus deinen heute gespeicherten Einheiten berechnet. Jede Quest bringt pro Tag nur einmal XP und lässt sich am selben Tag rückgängig machen. Die Mengen steigen mit jedem Rang um 10 %. An höchstens einem Tag pro Woche kann eine Critical Quest erscheinen: doppelte Menge, vierfache XP.</p>
    ${titlesHTML()}
    <div class="section-heading"><h2>Letzte XP</h2></div>
    <div class="card">${log.length ? `<div class="list">${log.map(([, e]) => `<div class="li"><span class="meta"><b>${esc(e.label || 'XP')}</b><span>${fmtDate(e.t)}</span></span><span class="end" style="color:var(--red)">+${fmtN(e.xp)} XP</span></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">Noch keine XP gesammelt. Schließe deine erste Quest ab!</p>'}</div>`;
}
function openRanks() {
  const xp = totalXP(); const ri = rankInfo(xp);
  const rows = RANKS.map((r, i) => {
    const state = i < ri.idx ? 'passed' : i === ri.idx ? 'current' : 'locked';
    return `<div class="rank-row ${state}"><img src="${rankImg(r)}" alt=""><span class="rc"><strong>${r.name}${state === 'current' ? ' · Aktuell' : ''}</strong><small>Freigeschaltet ab ${fmtN(r.xp)} XP</small></span><span class="rt">${state === 'passed' ? 'Erreicht' : state === 'current' ? 'Aktuell' : fmtN(r.xp) + ' XP'}</span></div>`;
  }).join('');
  openSheet({
    id: 'ranks', eyebrow: `Dein Rangpfad · ${RANKS.length} Ränge`, title: 'Rangübersicht',
    body: `<p class="small muted" style="margin:0">Die XP-Ziele steigen von Rang zu Rang. Wer täglich alle Quests erledigt, erreicht SSS in etwa einem Jahr. Dein Rang ergibt sich allein aus deiner XP-Summe; rückgängig gemachte Quests ziehen ihre XP wieder ab.</p>
      <div class="card flat"><div class="spread"><span class="eyebrow">Aktueller Rang</span><b class="red" style="font-size:20px">${ri.cur.rank}</b></div>
        <p style="margin:8px 0 12px">${ri.next ? `Noch ${fmtN(ri.toNext)} XP bis ${ri.next.rank}` : 'Höchster Rang erreicht'}</p>
        <div class="xp-track" style="margin-top:0"><div class="xp-fill" style="width:${(ri.pct * 100).toFixed(1)}%"></div></div>
        <div class="xp-meta"><span>${fmtN(xp)} / ${ri.next ? fmtN(ri.next.xp) : 'MAX'} XP</span><span>${Math.round(ri.pct * 100)}%</span></div></div>
      <div class="card" style="padding:8px 12px">${rows}</div>`
  });
}

/* =========================================================
   Einstellungen
   ========================================================= */
function openSettings(focusRest) {
  openSheet({ id: 'settings', title: focusRest ? 'Pausen-Timer' : 'Einstellungen', body: settingsHTML(focusRest) });
}
function settingsHTML(onlyRest) {
  const s = S.settings; const cur = S.active && S.active.rest ? S.active.rest.dur : null;
  const presets = [60, 90, 120, 180];
  const rest = `<div class="card flat stack"><h3>Satzpausen-Timer</h3>
      <div class="label">Standardwert für neue Trainings</div>
      <div class="row"><button class="mini-btn" data-a="set-rest" data-v="-15" aria-label="15 Sekunden weniger">${ICON.minus}</button>
        <div class="grow center" style="font-size:24px;font-weight:800" aria-live="polite">${fmtRest(s.restDefault)}</div>
        <button class="mini-btn" data-a="set-rest" data-v="15" aria-label="15 Sekunden mehr">${ICON.plus}</button></div>
      <div class="chips wrap">${presets.map(p => `<button class="chip" data-a="set-rest-abs" data-v="${p}" aria-pressed="${s.restDefault === p}">${fmtRest(p)}</button>`).join('')}</div>
      ${cur != null ? `<div class="small muted">Aktuelles Training: ${fmtRest(cur)} ${cur !== s.restDefault ? '<button class="linkbtn" data-a="apply-rest">Standard übernehmen</button>' : ''}</div>` : ''}
      <label class="check"><input type="checkbox" data-ch="set-autorest"${s.autoRest ? ' checked' : ''}> Timer nach jedem erledigten Satz automatisch starten</label>
      <label class="check"><input type="checkbox" data-ch="set-sound"${s.sound ? ' checked' : ''}> Signalton am Ende der Pause</label>
      <label class="check"><input type="checkbox" data-ch="set-awake"${s.keepAwake !== false ? ' checked' : ''}> Bildschirm während des Trainings anlassen</label></div>`;
  if (onlyRest) return rest;
  return `<label class="field"><span>Dein Name (für die Begrüßung, optional)</span><input class="input" data-in="set-name" value="${esc(s.name)}" maxlength="30" placeholder="Name"></label>
    ${rest}
    <div class="card flat stack"><h3>Daten</h3>
      <p class="small muted" style="margin:0">Alle Daten werden ausschließlich lokal in diesem Browser auf diesem Gerät gespeichert. Es gibt keine Cloud-Synchronisierung. Wenn du Browserdaten löschst, gehen sie verloren – sichere sie bei Bedarf als Datei.</p>
      <p class="small" style="margin:0">Letzte Sicherung: <b>${s.lastBackup ? fmtDate(s.lastBackup) : 'noch keine'}</b> · Erinnerung alle ${BACKUP_DAYS} Tage. Speichere immer unter demselben Namen („${BACKUP_FILE}“) und ersetze die alte Datei.</p>
      <div class="btn-row"><button class="btn ghost small" data-a="export-data">Als Datei sichern</button><button class="btn ghost small" data-a="import-data">Datei importieren</button></div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
      <button class="btn danger small" data-a="reset-data">${ICON.trash} Alle Daten löschen</button></div>
    <p class="note center">KAIZEN 改善 · Trainingslogbuch · funktioniert offline</p>`;
}
function refreshSettings() { const sh = findSheet('settings'); if (sh) sh.set(settingsHTML(sh.el.querySelector('h2').textContent === 'Pausen-Timer')); }

/* =========================================================
   Aktionen (Event-Delegation)
   ========================================================= */
const A = {
  'sheet-close': (el) => { const b = el.closest('.backdrop'); const sh = sheetStack.find(s => s.el === b); closeSheet(sh); },
  'train-seg': (el) => { UI.trainSeg = el.dataset.v; if (UI.tab !== 'train') setTab('train'); else { renderView(); window.scrollTo(0, 0); } persistUI(); },
  'goto-workout': () => { UI.trainSeg = 'workout'; setTab('train'); },
  'goto-history': () => { UI.homeTab = 'history'; setTab('home'); },
  'goto-plans': () => { UI.trainSeg = 'plans'; setTab('train'); },
  'home-tab': (el) => { UI.homeTab = el.dataset.v; renderView(); persistUI(); },
  'goto-quests': () => { while (sheetStack.length) closeSheet(); setTab('quests'); },
  'start-free': () => openStartChooser(),
  'split-pick': (el) => splitPick(el.dataset.v),
  'split-back': () => splitBack(),
  'split-opt': (el) => splitOpt(el.dataset.k, el.dataset.v),
  'split-extra': (el) => splitExtra(el.dataset.v),
  'split-swap': (el) => splitSwap(+el.dataset.i),
  'split-reroll': () => splitReroll(),
  'split-go': () => splitGo(),
  'split-empty': () => splitEmpty(),
  'pick-template': () => { UI.trainSeg = 'plans'; setTab('train'); },
  'start-template': (el) => { const t = getTpl(el.dataset.id); if (t) startWorkout(t); },
  'open-workout': (el) => openWorkout(el.dataset.id),
  'open-ranks': () => openRanks(),
  'open-settings': () => openSettings(false),
  'open-rest-settings': () => openSettings(true),

  /* Muskelkarte & Fortschritt */
  'map-filter': (el) => { UI.mapFilter = el.dataset.v; if (UI.mapSel && !MUSCLE_FILTERS[UI.mapFilter].muscles.includes(UI.mapSel)) UI.mapSel = null; rerenderMuscle(); persistUI(); },
  'map-sel': (el) => { UI.mapSel = UI.mapSel === el.dataset.m ? null : el.dataset.m; rerenderMuscle(); },

  /* Laufendes Training */
  'add-exercise': () => openPicker((exId, vid) => { addItemToActive(exId, vid); renderView(); const it = S.active.items[S.active.items.length - 1]; setTimeout(() => { const c = $('#ex-' + it.uid); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); }),
  'item-up': (el) => moveItem(el.dataset.uid, -1),
  'item-down': (el) => moveItem(el.dataset.uid, 1),
  'item-remove': async (el) => {
    const it = findItem(el.dataset.uid); if (!it) return;
    const inf = itemInfo(it.exId, it.variantId);
    const hasData = it.sets.some(s => s.done || s.w !== '' || s.r !== '');
    if (hasData && !(await confirmDialog(`„${esc(inf.name)}“ mit allen eingetragenen Sätzen aus dem Training entfernen?`, 'Entfernen', true))) return;
    S.active.items = S.active.items.filter(i => i.uid !== it.uid); save('active'); renderView();
  },
  'add-set': (el) => { const it = findItem(el.dataset.uid); if (!it) return; const last = it.sets[it.sets.length - 1]; it.sets.push({ w: last ? last.w : '', r: last ? last.r : '', done: false }); save('active'); renderView(); },
  'remove-set': (el) => { const it = findItem(el.dataset.uid); if (!it || !it.sets.length) return; it.sets.pop(); save('active'); renderView(); },
  'use-prev': (el) => {
    const it = findItem(el.dataset.uid); const si = +el.dataset.si; const prev = prevSetsFor(it.exId, it.variantId); if (!prev) return;
    const p = prev.sets[si] || prev.sets[prev.sets.length - 1]; it.sets[si].w = String(p.w).replace('.', ','); it.sets[si].r = String(p.r); save('active'); renderView();
  },
  'toggle-set': (el) => {
    unlockAudio();
    const it = findItem(el.dataset.uid); const si = +el.dataset.si; const s = it.sets[si];
    if (!s.done) {
      const prev = prevSetsFor(it.exId, it.variantId); const p = prev ? (prev.sets[si] || prev.sets[prev.sets.length - 1]) : null;
      if (s.r === '' && p) s.r = String(p.r);
      if (s.w === '' && p) s.w = String(p.w).replace('.', ',');
      const r = parseNum(s.r);
      if (!(r > 0)) { toast('Bitte zuerst die Wiederholungen eintragen.'); const inp = $(`input[data-in="set-r"][data-uid="${it.uid}"][data-si="${si}"]`); if (inp) inp.focus(); return; }
      if (s.w === '') s.w = '0';
      s.done = true; save('active');
      if (S.settings.autoRest) { S.active.rest.endAt = null; S.active.rest.left = null; restStart(); }
    } else { s.done = false; save('active'); }
    checkRecord(it);
    renderView();
  },
  'finish-workout': () => finishWorkout(),
  'confirm-finish': () => commitFinish(),
  'discard-workout': async () => {
    if (!(await confirmDialog('Das laufende Training wird gelöscht und nicht gespeichert. Das kann nicht rückgängig gemacht werden.', 'Verwerfen', true, 'Training verwerfen?'))) return;
    dropActiveRecords(S.active.id); S.active = null; save('active'); renderView(); toast('Training verworfen.');
  },
  'save-active-as-template': () => {
    if (!S.active.items.length) { toast('Füge zuerst Übungen hinzu.'); return; }
    templateFromItems(S.active.name, S.active.items.map(i => ({ exId: i.exId, variantId: i.variantId, sets: Math.max(1, i.sets.length), reps: parseInt(i.sets.map(s => s.r).filter(Boolean).pop(), 10) || 10 })));
  },
  'save-workout-as-template': (el) => {
    const w = S.workouts.find(x => x.id === el.dataset.id); if (!w) return;
    templateFromItems(w.name, w.exercises.map(e => ({ exId: e.exId, variantId: e.variantId, sets: e.sets.length, reps: e.sets[e.sets.length - 1].r })));
  },
  'delete-workout': async (el) => {
    const id = el.dataset.id;
    if (!(await confirmDialog('Diese Einheit dauerhaft aus dem Verlauf löschen? Bereits abgeholte Quest-XP bleiben erhalten.', 'Löschen', true, 'Einheit löschen?'))) return;
    S.workouts = S.workouts.filter(w => w.id !== id); save('workouts'); updateStreak();
    closeSheet(findSheet('workout')); renderView(); toast('Einheit gelöscht.');
  },

  /* Pausen-Timer */
  'rest-start': () => { unlockAudio(); restStart(); },
  'rest-pause': () => restPause(),
  'rest-stop': () => restStop(),
  'rest-adj': (el) => restAdjust(+el.dataset.v),

  /* Vorlagen */
  'new-template': () => openTemplateEditor(null),
  'edit-template': (el) => openTemplateEditor(getTpl(el.dataset.id)),
  'delete-template': async (el) => {
    const t = getTpl(el.dataset.id); if (!t) return;
    if (t.builtin) {
      if (!(await confirmDialog(`Beispielvorlage „${esc(t.name)}“ ausblenden? Du kannst sie jederzeit wiederherstellen.`, 'Ausblenden', true))) return;
      if (!S.hiddenTpl.includes(t.id)) S.hiddenTpl.push(t.id); save('hiddenTpl');
    } else {
      if (!(await confirmDialog(`Vorlage „${esc(t.name)}“ endgültig löschen?`, 'Löschen', true))) return;
      S.templates = S.templates.filter(x => x.id !== t.id); save('templates');
    }
    renderView(); toast('Vorlage entfernt.');
  },
  'restore-templates': () => { S.hiddenTpl = []; save('hiddenTpl'); renderView(); toast('Vorlagen wiederhergestellt.'); },
  'tpl-add': () => openPicker((exId, vid) => { tplDraft.items.push({ exId, variantId: vid, sets: 3, reps: 10 }); refreshTpl(); }, 'Übung zur Vorlage'),
  'tpl-up': (el) => { swap(tplDraft.items, +el.dataset.i, -1); refreshTpl(); },
  'tpl-down': (el) => { swap(tplDraft.items, +el.dataset.i, 1); refreshTpl(); },
  'tpl-remove': (el) => { tplDraft.items.splice(+el.dataset.i, 1); refreshTpl(); },
  'tpl-reset': async () => {
    if (!(await confirmDialog('Alle Änderungen an dieser Beispielvorlage verwerfen?', 'Zurücksetzen', true))) return;
    S.templates = S.templates.filter(t => t.id !== tplDraft.id); save('templates'); closeSheet(findSheet('tpl-edit')); renderView(); toast('Vorlage zurückgesetzt.');
  },
  'tpl-save': () => {
    const d = tplDraft;
    if (!d.name.trim()) { toast('Bitte gib der Vorlage einen Namen.'); const i = $('[data-in="tpl-name"]'); if (i) i.focus(); return; }
    if (!d.items.length) { toast('Füge mindestens eine Übung hinzu.'); return; }
    saveTemplate({ id: d.id, name: d.name.trim(), desc: d.desc.trim(), items: d.items });
    closeSheet(findSheet('tpl-edit')); renderView(); toast('Vorlage gespeichert.');
  },

  /* Bibliothek */
  'lib-group': (el) => { const v = el.dataset.v; UI.libGroup = UI.libGroup === v && el.classList.contains('chip') ? '' : v; $$('[data-a="lib-group"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === UI.libGroup)); updateLibraryList(); },
  'new-exercise': () => openExerciseEditor(null),
  'open-exercise': (el) => openExercise(el.dataset.id, el.dataset.vid),
  'detail-variant': (el) => { detailState.vid = el.dataset.v; findSheet('ex-detail').set(exDetailHTML()); },
  'detail-add': () => { addItemToActive(detailState.id, detailState.vid); closeSheet(findSheet('ex-detail')); UI.trainSeg = 'workout'; setTab('train'); toast('Übung zum Training hinzugefügt.'); },
  'detail-start': async () => {
    const { id, vid } = detailState; closeSheet(findSheet('ex-detail'));
    newActive(`Training ${new Date().toLocaleDateString('de-DE', { weekday: 'long' })}`, null, []); addItemToActive(id, vid);
    UI.trainSeg = 'workout'; setTab('train'); toast('Training gestartet.');
  },
  'edit-exercise': () => openExerciseEditor(getEx(detailState.id)),
  'hide-exercise': () => { if (!S.hiddenEx.includes(detailState.id)) S.hiddenEx.push(detailState.id); save('hiddenEx'); findSheet('ex-detail').set(exDetailHTML()); renderView(); toast('Übung ausgeblendet. Über „Ausgeblendete anzeigen“ wieder auffindbar.'); },
  'unhide-exercise': () => { S.hiddenEx = S.hiddenEx.filter(x => x !== detailState.id); save('hiddenEx'); findSheet('ex-detail').set(exDetailHTML()); renderView(); toast('Übung wieder eingeblendet.'); },
  'delete-exercise': async () => {
    const ex = getEx(detailState.id);
    if (!(await confirmDialog(`Eigene Übung „${esc(ex.name)}“ löschen? Gespeicherte Trainings bleiben erhalten.`, 'Löschen', true))) return;
    S.customEx = S.customEx.filter(e => e.id !== ex.id); save('customEx');
    closeSheet(findSheet('ex-detail')); renderView(); toast('Übung gelöscht.');
  },
  'ex-var-add': () => { exDraft.variants.push({ id: 'v_' + uid(), name: '', primary: [], secondary: [], hint: '', muscles: '', addActive: !!S.active }); refreshEx(); },
  'ex-var-remove': (el) => { if (exDraft.variants.length > 1) { exDraft.variants.splice(+el.dataset.i, 1); refreshEx(); } },
  'ex-var-muscle': (el) => {
    const v = exDraft.variants[+el.dataset.i]; const m = el.dataset.m;
    if (v.primary.includes(m)) { v.primary = v.primary.filter(x => x !== m); v.secondary.push(m); }
    else if (v.secondary.includes(m)) v.secondary = v.secondary.filter(x => x !== m);
    else v.primary.push(m);
    refreshEx();
  },
  'ex-reset': async () => {
    if (!(await confirmDialog('Alle Anpassungen an dieser Übung verwerfen und den Standard wiederherstellen?', 'Zurücksetzen', true))) return;
    delete S.exOverrides[exDraft.id]; save('exOverrides'); closeSheet(findSheet('ex-edit'));
    const ds = findSheet('ex-detail'); if (ds) { detailState.vid = getVariant(getEx(detailState.id), detailState.vid).id; ds.setTitle(getEx(detailState.id).name); ds.set(exDetailHTML()); }
    renderView(); toast('Übung zurückgesetzt.');
  },
  'ex-save': () => {
    const d = exDraft;
    if (!d.name.trim()) { toast('Bitte gib der Übung einen Namen.'); return; }
    for (let i = 0; i < d.variants.length; i++) {
      const v = d.variants[i];
      if (!v.name.trim()) { toast(`Variante ${i + 1}: Bitte einen Namen eingeben.`); return; }
      if (!v.primary.length) { toast(`Variante ${i + 1}: Bitte mindestens einen Hauptmuskel wählen.`); return; }
    }
    const data = { name: d.name.trim(), group: d.group, equipment: d.equipment, tips: d.tips.trim(), variants: d.variants.map(v => ({ id: v.id, name: v.name.trim(), primary: v.primary, secondary: v.secondary, hint: v.hint.trim(), muscles: v.muscles || [...v.primary, ...v.secondary].map(m => MUSCLES[m]).join(' · ') })) };
    if (d.builtin) { S.exOverrides[d.id] = data; save('exOverrides'); }
    else {
      const ex = { id: d.id, custom: true, ...data };
      const i = S.customEx.findIndex(e => e.id === d.id); if (i >= 0) S.customEx[i] = ex; else S.customEx.push(ex);
      save('customEx');
    }
    closeSheet(findSheet('ex-edit'));
    const toAdd = S.active ? d.variants.filter(v => v.addActive && getEx(d.id).variants.some(x => x.id === v.id)) : [];
    if (toAdd.length) {
      toAdd.forEach(v => addItemToActive(d.id, v.id));
      const ds0 = findSheet('ex-detail'); if (ds0) closeSheet(ds0);
      UI.trainSeg = 'workout'; setTab('train');
      toast(toAdd.length === 1 ? 'Gespeichert und zum Training hinzugefügt.' : `Gespeichert, ${toAdd.length} Varianten zum Training hinzugefügt.`);
      return;
    }
    const ds = findSheet('ex-detail');
    if (ds) { detailState.vid = getVariant(getEx(d.id), detailState.vid).id; ds.setTitle(getEx(d.id).name); ds.set(exDetailHTML()); }
    else if (d.isNew) openExercise(d.id);
    renderView(); toast('Übung gespeichert.');
  },
  'pick-group': (el) => { pickerState.group = el.dataset.v; $$('[data-a="pick-group"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pickerState.group)); $('#pickList').innerHTML = pickerListHTML(); },
  'pick-ex': (el) => {
    const ex = getEx(el.dataset.id);
    if (ex.variants.length === 1) return pickDone(ex.id, ex.variants[0].id);
    pickerState.open = pickerState.open === ex.id ? null : ex.id; $('#pickList').innerHTML = pickerListHTML();
    const open = $('.picker-item.open'); if (open) open.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  'pick-var': (el) => pickDone(el.dataset.id, el.dataset.v),

  /* Quests */
  'quest-claim': (el) => {
    const q = questsFor(todayKey()).find(x => x.key === el.dataset.k);
    if (!q || q.claimed) { toast('Diese Quest wurde heute bereits abgeholt.'); return; }
    if (!q.done) { toast('Quest noch nicht erfüllt.'); return; }
    const before = rankInfo(totalXP()).idx;
    addXP(q.key, q.xp, `${q.isCritical ? 'Critical Quest' : 'Quest'}: ${q.title}`); updateStreak(); renderView();
    const after = rankInfo(totalXP());
    if (after.idx > before) rankUpScene(after.cur, `${q.title} · +${q.xp} XP`);
    else systemPop(q.isCritical ? 'CRITICAL CLEAR' : 'QUEST CLEAR', `${q.title} · +${q.xp} XP`);
    setTimeout(checkTitles, 2000);
  },
  'quest-undo': (el) => {
    if (!el.dataset.k.startsWith(`q:${todayKey()}:`)) { toast('Nur heutige Quests können zurückgenommen werden.'); return; }
    removeXP(el.dataset.k); updateStreak(); renderView(); toast('Quest zurückgesetzt, XP abgezogen.');
  },

  /* Einstellungen */
  'set-rest': (el) => { S.settings.restDefault = clamp(S.settings.restDefault + (+el.dataset.v), 15, 600); save('settings'); refreshSettings(); renderRestbar(); },
  'set-rest-abs': (el) => { S.settings.restDefault = +el.dataset.v; save('settings'); refreshSettings(); renderRestbar(); },
  'apply-rest': () => { if (S.active) { ensureRest(); S.active.rest.dur = S.settings.restDefault; save('active'); } refreshSettings(); renderRestbar(); },
  'export-data': () => {
    const data = { app: 'KAIZEN', version: 1, exportedAt: new Date().toISOString() };
    Object.keys(KEYS).filter(k => k !== 'ui').forEach(k => { data[k] = S[k]; });
    const json = JSON.stringify(data, null, 2), fname = BACKUP_FILE;
    const download = () => {
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('Sicherungsdatei erstellt.'); markBackup();
    };
    /* iPhone/iPad (auch als Home-Bildschirm-App): Teilen-Menü → „In Dateien sichern“ */
    let file = null;
    try { file = new File([json], fname, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'KAIZEN-Sicherung' }).then(() => { toast('Sicherung gespeichert.'); markBackup(); }).catch((err) => { if (!err || err.name !== 'AbortError') download(); });
    } else download();
  },
  'apply-prog': (el) => applyProgression(el),
  'backup-snooze': () => snoozeBackup(),
  'boss-claim': () => claimBoss(),
  'equip-title': (el) => equipTitle(el),
  'open-calendar': () => openCalendar(),
  'cal-day': (el) => calendarDay(el),
  'cal-year': (el) => shiftCalYear(el),
  'rec-all': () => { recShowAll = !recShowAll; const c = $('#recordCard'); if (c) c.innerHTML = recordListHTML(); },
  'import-data': () => { const f = $('#importFile'); f.value = ''; f.click(); },
  'reset-data': async () => {
    if (!(await confirmDialog('Alle Trainings, Vorlagen, eigenen Übungen, XP und Einstellungen auf diesem Gerät löschen? Dies kann nicht rückgängig gemacht werden.', 'Alles löschen', true, 'Alle Daten löschen?'))) return;
    Object.values(KEYS).forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* egal */ } });
    loadAll(); while (sheetStack.length) closeSheet(); setTab('home'); toast('Alle Daten gelöscht.');
  }
};
function pickDone(exId, vid) {
  const cb = pickerState.onPick; closeSheet(findSheet('picker'));
  const inf = itemInfo(exId, vid);
  if (cb) cb(exId, vid);
  toast(`${inf.name} (${inf.variantName}) hinzugefügt.`);
}
function swap(arr, i, d) { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }
function moveItem(u, d) { const i = S.active.items.findIndex(x => x.uid === u); swap(S.active.items, i, d); save('active'); renderView(); }
function refreshTpl() { const sh = findSheet('tpl-edit'); if (sh) sh.set(tplEditorHTML()); }
function refreshEx() { const sh = findSheet('ex-edit'); if (sh) sh.set(exEditorHTML()); }
function rerenderMuscle() { const c = $('#muscleCard'); if (c) c.innerHTML = muscleCardHTML(); }

/* Eingaben (ohne Neu-Rendern, damit der Fokus erhalten bleibt) */
const IN = {
  'wo-name': (el) => { S.active.name = el.value; save('active'); },
  'set-w': (el) => { const it = findItem(el.dataset.uid); it.sets[+el.dataset.si].w = el.value.replace(/[^0-9.,]/g, ''); save('active'); updateSum(); },
  'set-r': (el) => { const it = findItem(el.dataset.uid); it.sets[+el.dataset.si].r = el.value.replace(/[^0-9]/g, ''); save('active'); updateSum(); },
  'lib-q': (el) => { UI.libQuery = el.value; updateLibraryList(); },
  'pick-q': (el) => { pickerState.q = el.value; pickerState.open = null; $('#pickList').innerHTML = pickerListHTML(); },
  'tpl-name': (el) => { tplDraft.name = el.value; },
  'tpl-desc': (el) => { tplDraft.desc = el.value; },
  'tpl-sets': (el) => { tplDraft.items[+el.dataset.i].sets = clamp(parseInt(el.value, 10) || 1, 1, 20); },
  'tpl-reps': (el) => { tplDraft.items[+el.dataset.i].reps = clamp(parseInt(el.value, 10) || 1, 1, 999); },
  'ex-name': (el) => { exDraft.name = el.value; },
  'ex-tips': (el) => { exDraft.tips = el.value; },
  'ex-var-name': (el) => { exDraft.variants[+el.dataset.i].name = el.value; },
  'ex-equip': (el) => { exDraft.equipment = el.value; },
  'ex-var-hint': (el) => { exDraft.variants[+el.dataset.i].hint = el.value; },
  'set-name': (el) => { S.settings.name = el.value.trim(); save('settings'); if (UI.tab === 'home') { const h = $('.hello h1'); if (h) h.innerHTML = greeting(); } }
};
const CH = {
  'prog-key': (el) => { UI.progKey = el.value; $('#progressCard').innerHTML = progressHTML(); persistUI(); },
  'map-range': (el) => { UI.mapRange = +el.value; rerenderMuscle(); persistUI(); },
  'item-variant': (el) => { const it = findItem(el.dataset.uid); it.variantId = el.value; save('active'); renderView(); },
  'lib-equip': (el) => { UI.libEquip = el.value; updateLibraryList(); },
  'lib-sort': (el) => { UI.libSort = el.value; updateLibraryList(); },
  'ex-var-add-active': (el) => { const v = exDraft && exDraft.variants[+el.dataset.i]; if (v) v.addActive = el.checked; },
  'lib-hidden': (el) => { UI.libShowHidden = el.checked; updateLibraryList(); },
  'tpl-variant': (el) => { tplDraft.items[+el.dataset.i].variantId = el.value; },
  'ex-group': (el) => { exDraft.group = el.value; },
  'set-autorest': (el) => { S.settings.autoRest = el.checked; save('settings'); },
  'set-awake': (el) => { S.settings.keepAwake = el.checked; save('settings'); syncWakeLock(); },
  'set-sound': (el) => { S.settings.sound = el.checked; save('settings'); if (el.checked) unlockAudio(); }
};
function updateSum() { const s = $('[data-live="sum"]'); if (s && S.active) s.innerHTML = workoutSumHTML(); }

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { e.preventDefault(); setTab(tab.dataset.tab); return; }
  const tip = e.target.closest('[data-tip]');
  if (tip) { showTip(tip); return; }
  const el = e.target.closest('[data-a]');
  if (el && A[el.dataset.a] && !el.disabled) { A[el.dataset.a](el, e); }
});
document.addEventListener('mouseover', (e) => { const tip = e.target.closest('[data-tip]'); if (tip) showTip(tip); });
document.addEventListener('focusin', (e) => { const tip = e.target.closest && e.target.closest('[data-tip]'); if (tip) showTip(tip); });
document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.in; if (k && IN[k]) IN[k](e.target); });
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.ch; if (k && CH[k]) CH[k](e.target);
  if (e.target.id === 'importFile' && e.target.files && e.target.files[0]) importFile(e.target.files[0]);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetStack.length) { e.preventDefault(); closeSheet(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-tip]')) { e.preventDefault(); showTip(e.target); }
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.sets input')) {
    const all = $$('.sets input'); const i = all.indexOf(e.target); if (all[i + 1]) all[i + 1].focus(); else e.target.blur();
  }
});

async function importFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!isObj(data) || !['KAIZEN', 'OVERDRIVE'].includes(data.app)) throw new Error('format');
    if (!(await confirmDialog('Die Daten aus der Datei ersetzen alle aktuellen Daten auf diesem Gerät. Fortfahren?', 'Importieren', true, 'Daten importieren?'))) return;
    Object.keys(KEYS).filter(k => k !== 'ui').forEach(k => { if (k in data) localStorage.setItem(KEYS[k], JSON.stringify(data[k])); });
    loadAll(); while (sheetStack.length) closeSheet(); setTab('home'); toast('Daten importiert.');
  } catch (e) { toast('Die Datei konnte nicht gelesen werden.'); }
}

/* =========================================================
   Takt: Trainingsdauer, Pausen-Timer, Tageswechsel
   ========================================================= */
let lastDay = todayKey();
function tick() {
  if (todayKey() !== lastDay) { lastDay = todayKey(); renderView(); }
  syncWakeLock();
  if (!S.active) return;
  const dur = fmtDur((Date.now() - S.active.start) / 1000);
  $$('[data-live="dur"]').forEach(n => { n.textContent = dur; });
  if (S.active.rest && S.active.rest.endAt && Date.now() >= S.active.rest.endAt) restDone();
  else renderRestbar();
}

/* =========================================================
   Start
   ========================================================= */
/* Übernahme von Daten der bisherigen OVERDRIVE-Version (Schlüssel „replog-…“), einmalig und ohne sie zu löschen */
function migrateLegacy() {
  try {
    if (localStorage.getItem('overdrive.migrated.v1') || S.workouts.length) return;
    const read = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } };
    const oldW = read('replog-workouts-v1', []), oldSys = read('replog-system-v1', {}), oldTpl = read('replog-custom-templates-v1', []);
    const oldCustom = read('replog-custom-exercises-v1', []), oldOver = read('replog-exercise-overrides-v1', []);
    const oldHiddenEx = read('replog-hidden-exercises-v1', []), oldHiddenTpl = read('replog-hidden-templates-v1', []);
    const slugId = (t) => String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'v';
    const nameToKey = Object.fromEntries(Object.entries(MUSCLES).map(([k, l]) => [l.toLowerCase(), k]));
    const keysFromText = (t) => String(t || '').split(/[·,\/]+/).map(x => nameToKey[x.trim().toLowerCase()]).filter(Boolean);
    /* Übung im alten Format ({name, category, equipment, focuses:[{name, muscles, cue, targets}]}) umwandeln */
    const convEx = (item, base) => {
      const focs = (Array.isArray(item.focuses) && item.focuses.length ? item.focuses : [{ name: 'Standard', muscles: item.muscles, cue: item.cue, targets: item.targets }]).filter(isObj);
      const used = new Set();
      const variants = focs.map(f => {
        const bv = base ? base.variants.find(v => v.name === f.name) : null;
        let id = bv ? bv.id : slugId(f.name); while (used.has(id)) id += '-2'; used.add(id);
        let primary = (Array.isArray(f.targets) && f.targets.length ? f.targets : Array.isArray(item.targets) && item.targets.length ? item.targets : keysFromText(f.muscles)).filter(m => MUSCLES[m]);
        if (!primary.length && bv) primary = bv.primary;
        primary = [...new Set(primary)];
        return { id, name: String(f.name || 'Standard'), muscles: String(f.muscles || ''), primary, secondary: bv ? bv.secondary.filter(m => !primary.includes(m)) : [], hint: String(f.cue || '') };
      });
      return { name: String(item.name || 'Übung'), group: GROUPS.includes(item.category) ? item.category : (base ? base.group : 'Core'), equipment: String(item.equipment || 'Körpergewicht'), tips: base ? base.tips : '', variants: variants.length ? variants : undefined };
    };
    const builtinByName = (name) => BUILTIN_EXERCISES.find(e => e.name === name);
    if (Array.isArray(oldHiddenEx)) oldHiddenEx.forEach(nm => { const b = builtinByName(nm); if (b && !S.hiddenEx.includes(b.id)) S.hiddenEx.push(b.id); });
    if (Array.isArray(oldOver)) oldOver.forEach(o => {
      if (!isObj(o) || !isObj(o.exercise)) return;
      const b = builtinByName(o.baseName); if (!b) return;
      const conv = convEx(o.exercise, normalizeExercise(b)); if (!conv.variants) delete conv.variants;
      S.exOverrides[b.id] = conv;
    });
    if (Array.isArray(oldCustom)) oldCustom.forEach(item => {
      if (!isObj(item) || !item.name || allExercises(true).some(e => e.name === item.name)) return;
      S.customEx.push(normalizeExercise({ ...convEx(item, null), id: 'c_' + uid(), custom: true }));
    });
    if (Array.isArray(oldHiddenTpl)) oldHiddenTpl.forEach(nm => { const t = BUILTIN_TEMPLATES.find(x => x.name === nm); if (t && !S.hiddenTpl.includes(t.id)) S.hiddenTpl.push(t.id); });
    const findEx = (name) => { const all = allExercises(true); const b = builtinByName(name); return all.find(e => e.name === name) || (b ? getEx(b.id) : null); };
    let n = 0;
    if (Array.isArray(oldW)) oldW.forEach(w => {
      if (!isObj(w) || !Array.isArray(w.exercises)) return;
      const end = new Date(w.date).getTime() || Date.now();
      const exercises = w.exercises.filter(isObj).map(e => {
        const ex = findEx(e.name); const v = ex ? (ex.variants.find(x => x.name === e.focus) || ex.variants[0]) : null;
        const raw = (Array.isArray(e.sets) ? e.sets : []).filter(isObj);
        const anyDone = raw.some(x => x.done);
        const sets = raw.filter(x => !anyDone || x.done).map(x => ({ w: Math.max(0, parseNum(x.weight) || 0), r: Math.round(parseNum(x.reps) || 0) })).filter(x => x.r > 0);
        return { exId: ex ? ex.id : 'alt-' + String(e.name || 'uebung'), variantId: v ? v.id : String(e.focus || 'std'), name: String(e.name || 'Übung'), variantName: v ? v.name : String(e.focus || ''), primary: v ? v.primary : [], secondary: v ? v.secondary : [], sets };
      }).filter(e => e.sets.length);
      if (!exercises.length) return;
      const dur = Math.max(1, Number(w.duration) || 1) * 60;
      S.workouts.push({ id: 'alt-' + uid(), name: String(w.name || 'Training'), start: end - dur * 1000, end, duration: dur, templateId: null, exercises }); n++;
    });
    S.workouts.sort((a, b) => b.end - a.end);
    if (isObj(oldSys) && Number(oldSys.xp) > 0) {
      S.game.ledger['legacy:xp'] = { xp: Number(oldSys.xp), label: 'Übernommene XP aus der vorherigen Version', t: Date.now(), day: '' };
      if (isObj(oldSys.completedByDay)) Object.keys(oldSys.completedByDay).forEach(day => { if ((oldSys.completedByDay[day] || []).length) S.game.ledger[`q:${day}:legacy`] = { xp: 0, label: 'Übernommener Quest-Tag', t: fromKey(day).getTime(), day }; });
    }
    if (Array.isArray(oldTpl)) oldTpl.forEach(t => {
      if (!isObj(t) || !Array.isArray(t.items)) return;
      const items = t.items.map(findEx).filter(Boolean).map(e => ({ exId: e.id, variantId: e.variants[0].id, sets: 3, reps: 10 }));
      if (items.length) S.templates.push(normalizeTemplate({ id: 't_' + uid(), name: t.name || 'Vorlage', desc: `${items.length} Übungen · übernommen`, items }));
    });
    const rest = Number(localStorage.getItem('replog-rest-duration-v1'));
    if (rest >= 15 && rest <= 600) S.settings.restDefault = rest;
    ['workouts', 'game', 'templates', 'settings', 'customEx', 'exOverrides', 'hiddenEx', 'hiddenTpl'].forEach(save);
    localStorage.setItem('overdrive.migrated.v1', '1');
    if (n) setTimeout(() => toast(`${n} ${n === 1 ? 'Einheit' : 'Einheiten'} aus der vorherigen Version übernommen.`), 600);
  } catch (e) { /* Übernahme ist optional */ }
}
function init() {
  loadAll();
  migrateLegacy();
  if (S.active && S.active.rest && S.active.rest.endAt && S.active.rest.endAt < Date.now()) { S.active.rest.endAt = null; S.active.rest.left = null; save('active'); }
  if (['plans', 'library'].includes(S.ui.trainSeg)) UI.trainSeg = S.ui.trainSeg;
  if (['start', 'progress', 'history'].includes(S.ui.homeTab)) UI.homeTab = S.ui.homeTab;
  if (S.ui.mapFilter && MUSCLE_FILTERS[S.ui.mapFilter]) UI.mapFilter = S.ui.mapFilter;
  if ([0, 7, 30].includes(S.ui.mapRange)) UI.mapRange = S.ui.mapRange;
  if (S.ui.progKey) UI.progKey = S.ui.progKey;
  const startTab = S.active ? 'train' : (['home', 'train', 'quests'].includes(S.ui.tab) ? S.ui.tab : 'home');
  if (S.active) UI.trainSeg = 'workout';
  if (!S.settings.lastBackup && !S.settings.backupSince) { S.settings.backupSince = Date.now(); save('settings'); }
  setTab(startTab);
  if (S.active) toast('Dein laufendes Training wurde wiederhergestellt.');
  setInterval(tick, 1000);
  setupUpdates();
  setTimeout(checkTitles, 1500);
  const hdr = () => document.documentElement.style.setProperty('--hdr-bg', window.scrollY > 8 ? '1' : '0');
  window.addEventListener('scroll', hdr, { passive: true }); hdr();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (UI.tab !== 'train' || UI.trainSeg !== 'workout') renderView(); } else if (S.active) save('active'); });
  window.addEventListener('pagehide', () => { if (S.active) save('active'); });
  window.addEventListener('storage', (e) => { if (Object.values(KEYS).includes(e.key)) { loadAll(); renderView(); } });
  if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(() => {}); }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
}
init();
