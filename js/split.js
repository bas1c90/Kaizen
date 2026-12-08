/* KAIZEN – Trainingsauswahl beim Start: Push / Pull / Legs / Oberkörper mit zufällig
   zusammengestellten Übungen und Varianten (je Kategorie, ohne Doppelungen). */
'use strict';

/* ---------- Einordnung der Übungen in Kategorien ---------- */
const SPLIT_CAT = {
  lat: ['latzug-am-kabel', 'klimmzug', 'klimmzug-assistiert', 'kabelueberzuege', 'rudern-am-kabelturm-eng-v-griff', 'rudern-an-der-maschine-neutral', 'pullover-maschine', 'straight-arm-pulldown', 'kurzhantelrudern-einarmig', 'einarmiges-kabelrudern'],
  upper: ['rudern-sitzend-am-kabel', 'brustgestuetztes-rudern', 'langhantelrudern', 'rudern-am-kabelturm-breit', 'rudern-an-der-maschine-breit', 't-bar-rudern', 'seal-row'],
  lower: ['rueckenstrecken', 'kreuzheben'],
  fly: ['butterfly-pec-deck', 'cable-fly'],
  quad: ['beinpresse', 'kniebeuge', 'beinstrecker', 'bulgarian-split-squat', 'hackenschmidt-kniebeuge', 'frontkniebeuge', 'goblet-squat', 'ausfallschritte'],
  ham: ['rumaenisches-kreuzheben', 'beinbeuger-sitzend', 'beinbeuger-liegend', 'nordic-hamstring-curl'],
  glute: ['hip-thrust', 'glute-bridge', 'kabel-kickback', 'kettlebell-swing'],
  abduct: ['hip-abduction'],
  adduct: ['hip-adduction', 'adduktion-am-kabel-stehend']
};
const SPLIT_LABEL = {
  press: 'Brust · drückend', fly: 'Brust · fliegend', chest: 'Brust', triceps: 'Trizeps', biceps: 'Bizeps',
  lat: 'Latissimus', upper: 'Oberer Rücken', lower: 'Unterer Rücken',
  shPush: 'Schultern', shPull: 'Hintere Schulter', shoulder: 'Schultern',
  quad: 'Quadrizeps', ham: 'Beinbeuger', calf: 'Waden', glute: 'Po', adduct: 'Adduktoren', abduct: 'Abduktoren', abs: 'Bauch'
};

function splitPrim(e) { return new Set(e.variants.flatMap(v => v.primary)); }
function splitIn(cat, e) {
  if (SPLIT_CAT[cat] && SPLIT_CAT[cat].includes(e.id)) return true;
  if (e.builtin === false || e.custom) return splitGuess(cat, e);
  return false;
}
/* Eigene Übungen anhand von Gruppe, Muskeln und Name einordnen */
function splitGuess(cat, e) {
  const p = splitPrim(e), n = e.name.toLowerCase(), g = e.group;
  const isFly = /fly|flie|butterfly|pec.?deck|crossover|cross-over/.test(n);
  switch (cat) {
    case 'fly': return g === 'Brust' && isFly;
    case 'lat': return g === 'Rücken' && p.has('lats') && !p.has('lowerBack') && !p.has('upperBack');
    case 'upper': return g === 'Rücken' && p.has('upperBack') && !p.has('lowerBack');
    case 'lower': return p.has('lowerBack');
    case 'quad': return g === 'Beine' && p.has('quads');
    case 'ham': return g === 'Beine' && p.has('hamstrings') && !p.has('quads') && !p.has('glutes');
    case 'glute': return g === 'Beine' && p.has('glutes') && !p.has('quads') && !/abduk|abduct/.test(n);
    case 'abduct': return /abduk|abduct/.test(n);
    case 'adduct': return p.has('adductors');
  }
  return false;
}
const SPLIT_MATCH = {
  press: e => e.group === 'Brust' && !splitIn('fly', e),
  fly: e => e.group === 'Brust' && splitIn('fly', e),
  chest: e => e.group === 'Brust',
  triceps: e => e.group === 'Arme' && splitPrim(e).has('triceps'),
  biceps: e => e.group === 'Arme' && splitPrim(e).has('biceps') && e.id !== 'reverse-curl',
  lat: e => splitIn('lat', e),
  upper: e => splitIn('upper', e),
  lower: e => splitIn('lower', e),
  shPush: e => e.group === 'Schultern' && (splitPrim(e).has('sideDelt') || splitPrim(e).has('frontDelt')),
  shPull: e => e.group === 'Schultern' && splitPrim(e).has('rearDelt'),
  shoulder: e => e.group === 'Schultern' && e.id !== 'shrugs',
  quad: e => splitIn('quad', e),
  ham: e => splitIn('ham', e),
  calf: e => splitPrim(e).has('calves'),
  glute: e => splitIn('glute', e),
  adduct: e => splitIn('adduct', e),
  abduct: e => splitIn('abduct', e),
  abs: e => e.group === 'Core'
};

/* ---------- Wie oft hast du welche Übung/Variante gemacht? ---------- */
function splitUsage() {
  const ex = {}, vr = {};
  const since = Date.now() - 120 * 864e5;
  S.workouts.forEach(w => {
    const weight = w.end >= since ? 2 : 1; // Jüngeres zählt doppelt
    const seen = new Set();
    w.exercises.forEach(e => {
      if (!seen.has(e.exId)) { ex[e.exId] = (ex[e.exId] || 0) + weight; seen.add(e.exId); }
      const k = e.exId + '|' + e.variantId; vr[k] = (vr[k] || 0) + weight;
    });
  });
  return { ex, vr };
}
function splitCandidates(slot, usage) {
  const list = allExercises(false).filter(SPLIT_MATCH[slot]);
  const order = new Map(list.map((e, i) => [e.id, i]));
  return list.sort((a, b) => (usage.ex[b.id] || 0) - (usage.ex[a.id] || 0) || order.get(a.id) - order.get(b.id));
}
function splitVariant(e, usage) {
  let best = e.variants[0], n = -1;
  e.variants.forEach(v => { const c = usage.vr[e.id + '|' + v.id] || 0; if (c > n) { n = c; best = v; } });
  return best.id;
}

/* ---------- Bauplan je Split ---------- */
const SPLITS = {
  push: { name: 'Push', sub: 'Brust · Trizeps · Schultern', counts: [5, 6], def: 5 },
  pull: { name: 'Pull', sub: 'Rücken · Bizeps · hintere Schulter', counts: [5, 6], def: 5 },
  legs: { name: 'Legs', sub: 'Quadrizeps · Beinbeuger · Extras', counts: [4, 5, 6], def: 5 },
  upper: { name: 'Oberkörper', sub: 'Rücken · Brust · Arme', counts: [6, 7], def: 6 }
};
let splitSt = null;

function splitSlots(o) {
  const n = o.count;
  if (o.type === 'push') {
    const s = ['press', 'press', 'press', 'fly', 'triceps'];
    if (n === 6) s.push(o.shoulder ? 'shPush' : 'triceps');
    return s;
  }
  if (o.type === 'pull') {
    const back = o.back === 'mix' ? ['lat', 'upper', 'upper', 'lower'] : ['lat', 'lat', 'upper', 'upper'];
    const s = [...back, 'biceps'];
    if (n === 6) s.push(o.shoulder ? 'shPull' : 'biceps');
    return s;
  }
  if (o.type === 'legs') {
    const extras = ['calf', 'glute', 'adduct', 'abduct'].filter(x => o.extras.includes(x)).slice(0, n - 2);
    const base = n - extras.length;
    const q = Math.ceil(base / 2), h = base - q;
    return [...Array(q).fill('quad'), ...Array(h).fill('ham'), ...extras];
  }
  // Oberkörper: 1 Lat, 1 oberer Rücken, 1 drückend, 1 fliegend, Bizeps, Trizeps (+ Schulter bei 7)
  const s = ['lat', 'upper', 'press', 'fly', 'biceps', 'triceps'];
  if (o.abs === 'chest') s[3] = 'abs';
  if (o.abs === 'back') s[1] = 'abs';
  if (n === 7) s.splice(4, 0, 'shoulder');
  return s;
}

/* Zufällige, aber stabile Reihenfolge je Kategorie (bis „Neu mischen“) */
function splitShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function splitRandomCands(slot) {
  const list = allExercises(false).filter(SPLIT_MATCH[slot]);
  if (!splitSt.order[slot]) splitSt.order[slot] = splitShuffle(list.map(e => e.id));
  const ord = splitSt.order[slot];
  list.forEach(e => { if (!ord.includes(e.id)) ord.push(e.id); });
  const pos = new Map(ord.map((id, i) => [id, i]));
  return list.sort((a, b) => pos.get(a.id) - pos.get(b.id));
}
function splitRandomVariant(e) {
  const vs = e.variants;
  if (!splitSt.vars[e.id] || !vs.some(v => v.id === splitSt.vars[e.id])) splitSt.vars[e.id] = vs[Math.floor(Math.random() * vs.length)].id;
  return splitSt.vars[e.id];
}
function splitBuild() {
  const used = new Set();
  const slots = splitSlots(splitSt);
  splitSt.picks = slots.map((slot, i) => {
    const cands = splitRandomCands(slot).filter(e => !used.has(e.id));
    const shift = (splitSt.shift[i] || 0) % Math.max(1, cands.length);
    const e = cands[shift];
    if (!e) return { slot, ex: null };
    used.add(e.id);
    return { slot, ex: e, vid: splitRandomVariant(e) };
  });
}

/* ---------- Oberfläche ---------- */
function openStartChooser() {
  if (S.active) return startWorkout(null); // zeigt den Hinweis „Training läuft“
  splitSt = null;
  openSheet({ id: 'split', title: 'Was trainierst du heute?', eyebrow: 'Training starten', body: splitChooseHTML() });
}
function splitSheet() { return sheetStack.find(s => s.id === 'split'); }
function splitChooseHTML() {
  return `<div class="split-grid">${Object.entries(SPLITS).map(([k, s]) => `<button class="split-card" data-a="split-pick" data-v="${k}"><b>${s.name}</b><span>${s.sub}</span></button>`).join('')}</div>
    <button class="btn ghost block" data-a="split-empty" style="margin-top:12px">${ICON.plus} Leer starten</button>`;
}
function splitSeg(label, key, opts) {
  return `<div class="label">${label}</div><div class="switch">${opts.map(([v, l]) => `<button data-a="split-opt" data-k="${key}" data-v="${v}" aria-pressed="${String(splitSt[key]) === String(v)}">${l}</button>`).join('')}</div>`;
}
function splitConfigHTML() {
  const o = splitSt, d = SPLITS[o.type];
  let opts = splitSeg('Anzahl Übungen', 'count', d.counts.map(c => [c, c]));
  if (o.type === 'pull') opts += splitSeg('Rücken', 'back', [['latup', '2 Lat · 2 oberer'], ['mix', 'Lat · oben · unten']]);
  if ((o.type === 'push' || o.type === 'pull') && o.count === 6)
    opts += splitSeg('6. Übung', 'shoulder', [[true, 'Schulter'], [false, o.type === 'push' ? '2. Trizeps' : '2. Bizeps']]);
  if (o.type === 'legs')
    opts += `<div class="label">Extras <span class="faint">(max. ${o.count - 2})</span></div><div class="chips wrap">${['calf', 'glute', 'adduct', 'abduct'].map(x => `<button class="chip" data-a="split-extra" data-v="${x}" aria-pressed="${o.extras.includes(x)}">${SPLIT_LABEL[x]}</button>`).join('')}</div>`;
  if (o.type === 'upper') opts += splitSeg('Bauch einbauen', 'abs', [['', 'Nein'], ['chest', 'statt Brust'], ['back', 'statt Rücken']]);
  const list = o.picks.map((p, i) => p.ex
    ? `<div class="li split-li"><span class="meta"><span class="split-slot">${SPLIT_LABEL[p.slot]}</span><b>${esc(p.ex.name)}</b><span>${esc(getVariant(p.ex, p.vid).name)}</span></span>
        <button class="mini-btn" data-a="split-swap" data-i="${i}" aria-label="Andere Übung für ${SPLIT_LABEL[p.slot]}">↻</button></div>`
    : `<div class="li split-li"><span class="meta"><span class="split-slot">${SPLIT_LABEL[p.slot]}</span><span>Keine passende Übung in der Bibliothek</span></span></div>`).join('');
  return `<div class="stack">${opts}</div>
    <div class="row" style="margin-top:14px;align-items:center"><div class="label grow" style="margin:0">Deine Übungen <span class="faint">(↻ tauscht aus)</span></div><button class="btn small ghost" data-a="split-reroll">🎲 Neu mischen</button></div>
    <div class="list">${list}</div>`;
}
function splitRender() {
  const sh = splitSheet(); if (!sh) return;
  splitBuild();
  sh.set(splitConfigHTML());
}
function splitPick(type) {
  const sh = splitSheet(); if (!sh) return;
  splitSt = { type, count: SPLITS[type].def, shoulder: true, back: 'latup', extras: ['calf', 'glute'], abs: '', shift: {}, picks: [], order: {}, vars: {} };
  sh.setTitle(SPLITS[type].name);
  if (!sh.foot) {
    const f = document.createElement('div'); f.className = 'sheet-f'; sh.el.querySelector('.sheet').appendChild(f);
    sh.el.querySelector('.sheet').classList.add('has-f'); sh.foot = f;
  }
  sh.setFoot(`<button class="btn ghost" data-a="split-back">Zurück</button><button class="btn primary" data-a="split-go">${ICON.play} Starten</button>`);
  splitRender();
}
function splitBack() {
  const sh = splitSheet(); if (!sh) return;
  splitSt = null; sh.setTitle('Was trainierst du heute?');
  if (sh.foot) { sh.foot.remove(); sh.foot = null; sh.el.querySelector('.sheet').classList.remove('has-f'); }
  sh.set(splitChooseHTML());
}
function splitOpt(k, v) {
  if (k === 'count') v = +v;
  if (k === 'shoulder') v = v === 'true';
  splitSt[k] = v; splitSt.shift = {};
  if (k === 'count' && splitSt.type === 'legs') splitSt.extras = splitSt.extras.slice(0, v - 2);
  splitRender();
}
function splitExtra(x) {
  const e = splitSt.extras;
  if (e.includes(x)) e.splice(e.indexOf(x), 1);
  else { if (e.length >= splitSt.count - 2) { toast(`Bei ${splitSt.count} Übungen sind höchstens ${splitSt.count - 2} Extras möglich.`); return; } e.push(x); }
  splitSt.shift = {}; splitRender();
}
function splitReroll() { splitSt.order = {}; splitSt.vars = {}; splitSt.shift = {}; splitRender(); }
function splitSwap(i) { splitSt.shift[i] = (splitSt.shift[i] || 0) + 1; splitRender(); }
function splitGo() {
  const picks = splitSt.picks.filter(p => p.ex);
  if (!picks.length) { toast('Keine passenden Übungen gefunden.'); return; }
  const items = picks.map(p => {
    const prev = prevSetsFor(p.ex.id, p.vid);
    const n = prev ? Math.max(1, Math.min(prev.sets.length, 8)) : 3;
    return { uid: uid(), exId: p.ex.id, variantId: p.vid, sets: Array.from({ length: n }, () => ({ w: '', r: '', done: false })) };
  });
  const name = SPLITS[splitSt.type].name;
  closeSheet(splitSheet()); splitSt = null;
  newActive(name, null, items);
  UI.trainSeg = 'workout'; setTab('train');
  toast(`${name} gestartet – viel Erfolg!`);
}
function splitEmpty() { closeSheet(splitSheet()); splitSt = null; startWorkout(null); }
