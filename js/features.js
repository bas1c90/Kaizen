/* KAIZEN – Erweiterungen: Bildschirm wach halten, Rekorde, Steigerungstipp, Updates,
   Sicherungs-Erinnerung, Titel, Wochenboss, Trainingskalender.
   Wird vor app.js geladen; alle Funktionen greifen erst beim Aufruf auf S/UI zu. */
'use strict';

/* =========================================================
   1. Bildschirm während des Trainings anlassen
   ========================================================= */
let wakeLock = null, wakePending = false, wakeFailAt = 0;
function syncWakeLock() {
  if (!('wakeLock' in navigator)) return;
  const want = !!S.active && S.settings.keepAwake !== false && !document.hidden;
  if (want && !wakeLock && !wakePending && Date.now() - wakeFailAt > 15000) {
    wakePending = true;
    navigator.wakeLock.request('screen')
      .then((l) => { wakeLock = l; l.addEventListener('release', () => { wakeLock = null; }); })
      .catch(() => { wakeFailAt = Date.now(); })
      .finally(() => { wakePending = false; });
  } else if (!want && wakeLock) {
    const l = wakeLock; wakeLock = null; l.release().catch(() => {});
  }
}
/* Manche Browser erlauben die Anfrage nur nach einer Berührung */
document.addEventListener('click', () => { wakeFailAt = 0; syncWakeLock(); }, true);
document.addEventListener('visibilitychange', syncWakeLock);

/* =========================================================
   2. Rekord-Moment beim Abhaken eines Satzes
   ========================================================= */
const PR_XP = 20;
function bestBefore(key) { return sessionsFor(key).reduce((m, s) => Math.max(m, s.best), 0); }
/** Prüft nach dem (Ab-)Haken, ob die Übung im laufenden Training eine neue Bestleistung hat. */
function checkRecord(it) {
  if (!S.active || !it) return;
  const key = exKey(it.exId, it.variantId);
  const lk = `pr:${S.active.id}:${key}`;
  const prev = bestBefore(key);
  let best = 0, bestSet = null;
  S.active.items.filter(i => exKey(i.exId, i.variantId) === key).forEach(i => i.sets.forEach(s => {
    if (!s.done) return;
    const w = parseNum(s.w) || 0, r = Math.round(parseNum(s.r) || 0), e = e1rm(w, r);
    if (e > best) { best = e; bestSet = { w, r }; }
  }));
  if (prev > 0 && best > prev + 1e-9) {
    if (S.game.ledger[lk]) return;
    const inf = itemInfo(it.exId, it.variantId);
    const before = rankInfo(totalXP()).idx;
    addXP(lk, PR_XP, `Rekord: ${inf.name}`);
    const after = rankInfo(totalXP());
    if (after.idx > before) rankUpScene(after.cur, `Neuer Rekord: ${inf.name} · +${PR_XP} XP`);
    else systemPop('NEW RECORD', `${inf.name} · ${fmtW(bestSet.w)} kg × ${bestSet.r} · +${PR_XP} XP`, true);
  } else if (S.game.ledger[lk]) removeXP(lk);
}
function dropActiveRecords(activeId) {
  Object.keys(S.game.ledger).filter(k => k.startsWith(`pr:${activeId}:`)).forEach(k => delete S.game.ledger[k]);
  save('game');
}

/* =========================================================
   3. Steigerungstipp: 12+ Wiederholungen im ersten Satz → mehr Gewicht
   ========================================================= */
const PROG_REPS = 12;
function progStep(exId) {
  const ex = getEx(exId); const eq = String(ex && ex.equipment || '').toLowerCase();
  if (/kurzhantel/.test(eq)) return 2;
  return 2.5;
}
function progressionTipHTML(it, prev) {
  if (!prev || !prev.sets.length) return '';
  const f = prev.sets[0];
  if (!(f.r >= PROG_REPS)) return '';
  if (!(f.w > 0)) return `<div class="prog-tip"><span class="prog-k">▲ STEIGERN</span><span>Letztes Mal ${f.r} Wdh. im 1. Satz – Zeit für Zusatzgewicht oder eine schwerere Variante.</span></div>`;
  const nw = Math.round((f.w + progStep(it.exId)) * 100) / 100;
  const applied = it.sets.some(s => Math.abs((parseNum(s.w) || 0) - nw) < 1e-6);
  return `<div class="prog-tip${applied ? ' on' : ''}"><span class="prog-k">▲ STEIGERN</span>
    <span>Letztes Mal ${fmtW(f.w)} kg × ${f.r} im 1. Satz → heute <b>${fmtW(nw)} kg</b></span>
    ${applied ? '<span class="prog-ok">✓ übernommen</span>' : `<button class="btn small primary" data-a="apply-prog" data-uid="${it.uid}" data-w="${nw}">Übernehmen</button>`}</div>`;
}
function applyProgression(el) {
  const it = findItem(el.dataset.uid); if (!it) return;
  const w = String(+el.dataset.w).replace('.', ',');
  it.sets.forEach(s => { if (!s.done) s.w = w; });
  save('active'); renderView(); toast(`${w} kg für alle offenen Sätze eingetragen.`);
}

/* =========================================================
   5. Hinweis auf neue Version
   ========================================================= */
function showUpdateBanner() {
  if ($('#updBanner')) return;
  const b = document.createElement('button');
  b.id = 'updBanner'; b.type = 'button'; b.className = 'upd-banner';
  b.innerHTML = '<span class="upd-k">[ SYSTEM ]</span><span>Neue Version verfügbar – <b>Tippen zum Laden</b></span>';
  b.addEventListener('click', () => { if (S.active) save('active'); location.reload(); });
  document.body.appendChild(b);
}
function setupUpdates() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) showUpdateBanner(); });
  const check = () => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 30 * 60 * 1000);
}

/* =========================================================
   6. Sicherungs-Erinnerung alle 14 Tage
   ========================================================= */
const BACKUP_DAYS = 14;
const BACKUP_FILE = 'kaizen-sicherung.json';
function backupDue() {
  if (!S.workouts.length) return 0;
  const s = S.settings; const now = Date.now();
  if (s.backupSnooze && now < s.backupSnooze) return 0;
  const last = s.lastBackup || s.backupSince || now;
  const days = Math.floor((now - last) / 86400000);
  return days >= BACKUP_DAYS ? days : 0;
}
function backupCardHTML() {
  const d = backupDue(); if (!d) return '';
  const txt = S.settings.lastBackup ? `Deine letzte Sicherung ist ${d} Tage her.` : `Du hast seit ${d} Tagen keine Sicherung erstellt.`;
  return `<section class="backup-card"><div class="grow"><p class="eyebrow">Sicherung fällig</p><p class="backup-t">${txt}</p>
    <p class="small muted" style="margin:4px 0 0">Im Teilen-Menü „In Dateien sichern“ wählen und die alte Datei ersetzen.</p></div>
    <div class="backup-b"><button class="btn primary small" data-a="export-data">Jetzt sichern</button><button class="btn ghost small" data-a="backup-snooze">Später</button></div></section>`;
}
function markBackup() { S.settings.lastBackup = Date.now(); delete S.settings.backupSnooze; save('settings'); if (UI.tab === 'home') renderView(); }
function snoozeBackup() { S.settings.backupSnooze = Date.now() + 3 * 86400000; save('settings'); renderView(); toast('Ich erinnere dich in 3 Tagen.'); }

/* =========================================================
   8. Wochenboss
   ========================================================= */
const BOSS_XP = 150;
const BOSSES = [
  { id: 'koloss', name: 'Eisenkoloss', metric: 'volume', min: 8000, desc: t => `Bewege diese Woche insgesamt ${fmtN(t)} kg Volumen.` },
  { id: 'oni', name: 'Oni der Tiefe', metric: 'unter', min: 12, max: 15, desc: t => `Erledige diese Woche ${t} Sätze mit Hauptfokus Unterkörper.` },
  { id: 'drache', name: 'Sturmdrache', metric: 'ober', min: 12, max: 15, desc: t => `Erledige diese Woche ${t} Sätze mit Hauptfokus Oberkörper.` },
  { id: 'shogun', name: 'Schattenshogun', metric: 'workouts', min: 3, desc: t => `Schließe diese Woche ${t} Trainings ab.` },
  { id: 'kraehe', name: 'Krähenkönig', metric: 'sets', min: 40, desc: t => `Erledige diese Woche insgesamt ${t} Sätze.` },
  { id: 'schlange', name: 'Jadeschlange', metric: 'core', min: 8, max: 15, desc: t => `Erledige diese Woche ${t} Sätze mit Hauptfokus Core.` },
  { id: 'tengu', name: 'Bergtengu', metric: 'arme', min: 12, max: 15, desc: t => `Erledige diese Woche ${t} Sätze mit Hauptfokus Arme.` }
];
function weekMetric(from, to, metric) {
  let v = 0;
  S.workouts.forEach(w => {
    if (w.end < from || w.end >= to) return;
    if (metric === 'workouts') { v++; return; }
    w.exercises.forEach(e => {
      if (metric === 'volume') e.sets.forEach(s => { v += s.w * s.r; });
      else if (metric === 'sets') v += e.sets.length;
      else if (e.primary.some(m => MUSCLE_FILTERS[metric].muscles.includes(m))) v += e.sets.length;
    });
  });
  return v;
}
function bossState() {
  const ws = startOfWeek(Date.now()); const wk = dayKey(ws);
  const boss = BOSSES[hashStr('boss:' + wk) % BOSSES.length];
  /* Ziel passt sich an: Schnitt der letzten 4 Wochen mit Training + 10 %, mindestens der Grundwert */
  const past = [1, 2, 3, 4].map(i => weekMetric(addDays(ws, -7 * i).getTime(), addDays(ws, -7 * (i - 1)).getTime(), boss.metric)).filter(v => v > 0);
  const avg = past.length ? past.reduce((a, b) => a + b, 0) / past.length : 0;
  let hp = Math.max(boss.min, avg * 1.1);
  hp = boss.metric === 'volume' ? Math.ceil(hp / 500) * 500 : Math.ceil(hp);
  if (boss.max) hp = Math.min(hp, boss.max); /* Muskelgruppen-Bosse: höchstens 15 Sätze */
  const dmg = weekMetric(ws.getTime(), addDays(ws, 7).getTime(), boss.metric);
  const key = `boss:${wk}`;
  const daysLeft = Math.max(1, Math.round((addDays(ws, 7) - startOfDay(Date.now())) / 86400000));
  return { boss, hp, dmg, left: Math.max(0, hp - dmg), defeated: dmg >= hp, claimed: !!S.game.ledger[key], key, daysLeft };
}
function bossCardHTML() {
  const b = bossState(); const pct = clamp(b.left / b.hp, 0, 1);
  const f = b.boss.metric === 'volume' ? (v => fmtN(v) + ' kg') : fmtN;
  const btn = b.claimed ? '<span class="boss-done">✓ Besiegt</span>'
    : b.defeated ? '<button class="quest-action claim" data-a="boss-claim">Boss besiegt – XP abholen</button>'
      : '<span class="boss-hint">Schaden machst du mit gespeicherten Trainings</span>';
  return `<section class="boss-card${b.defeated ? ' down' : ''}">
    <div class="boss-top"><span class="boss-icon" aria-hidden="true"><img src="assets/bosses/${b.boss.id}.webp" alt=""></span>
      <div class="grow"><p class="boss-k">WOCHENBOSS · NOCH ${b.daysLeft} ${b.daysLeft === 1 ? 'TAG' : 'TAGE'}</p><h3>${esc(b.boss.name)}</h3><p class="boss-d">${esc(b.boss.desc(b.hp))}</p></div>
      <div class="quest-reward">+${BOSS_XP} XP</div></div>
    <div class="boss-hp" role="progressbar" aria-label="Lebenspunkte ${esc(b.boss.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}"><div class="boss-hp-fill" style="width:${(pct * 100).toFixed(1)}%"></div></div>
    <div class="boss-meta"><span>HP ${f(b.left)} / ${f(b.hp)}</span><span>${f(Math.min(b.dmg, b.hp))} Schaden</span></div>
    ${btn}</section>`;
}
function claimBoss() {
  const b = bossState();
  if (!b.defeated || b.claimed) return;
  const before = rankInfo(totalXP()).idx;
  addXP(b.key, BOSS_XP, `Wochenboss: ${b.boss.name}`); renderView();
  const after = rankInfo(totalXP());
  if (after.idx > before) rankUpScene(after.cur, `Wochenboss ${b.boss.name} besiegt · +${BOSS_XP} XP`);
  else systemPop('BOSS BESIEGT', `${b.boss.name} · +${BOSS_XP} XP`, true);
  setTimeout(checkTitles, 2800);
}
const bossClaimable = () => { const b = bossState(); return b.defeated && !b.claimed; };

/* =========================================================
   7. Titel
   ========================================================= */
function titleStats() {
  const st = { workouts: S.workouts.length, streak: Math.max(S.game.streak.best || 0, S.game.streak.current || 0), prs: 0, maxVol: 0, totalVol: 0, quests: 0, critical: 0, bosses: 0, early: 0, late: 0, rank: rankInfo(totalXP()).idx };
  S.workouts.forEach(w => {
    const v = workoutVolume(w); st.totalVol += v; st.maxVol = Math.max(st.maxVol, v);
    const hs = new Date(w.start).getHours(), he = new Date(w.end).getHours();
    if (hs < 7) st.early++;
    if (he >= 22 || hs >= 22) st.late++;
  });
  trainedKeys().forEach(k => { let best = 0; sessionsFor(k.key).forEach(s => { if (best > 0 && s.best > best) st.prs++; best = Math.max(best, s.best); }); });
  Object.entries(S.game.ledger).forEach(([k, e]) => {
    if (k.startsWith('q:')) { st.quests++; if (/^Critical/.test(e.label || '')) st.critical++; }
    else if (k.startsWith('boss:')) st.bosses++;
  });
  return st;
}
const TITLES = [
  { id: 'erwacht', name: 'Der Erwachte', how: 'Erstes Training gespeichert', v: s => s.workouts, goal: 1 },
  { id: 'klinge', name: 'Klingenträger', how: '10 Trainings', v: s => s.workouts, goal: 10 },
  { id: 'meister', name: 'Schwertmeister', how: '50 Trainings', v: s => s.workouts, goal: 50 },
  { id: 'hundert', name: 'Hundert Schläge', how: '100 Trainings', v: s => s.workouts, goal: 100 },
  { id: 'unbeugsam', name: 'Unbeugsam', how: '7 Tage Serie', v: s => s.streak, goal: 7 },
  { id: 'eisern', name: 'Eiserner Wille', how: '30 Tage Serie', v: s => s.streak, goal: 30 },
  { id: 'grenze', name: 'Grenzbrecher', how: 'Erste Bestleistung', v: s => s.prs, goal: 1 },
  { id: 'rekord', name: 'Rekordjäger', how: '25 Bestleistungen', v: s => s.prs, goal: 25 },
  { id: 'tonne', name: 'Tonnenträger', how: '10 t Volumen in einer Einheit', v: s => s.maxVol, goal: 10000, fmt: v => fmtVol(v) },
  { id: 'berg', name: 'Bergversetzer', how: '250 t Volumen insgesamt', v: s => s.totalVol, goal: 250000, fmt: v => fmtVol(v) },
  { id: 'pflicht', name: 'Pflichtbewusst', how: '50 Quests abgeschlossen', v: s => s.quests, goal: 50 },
  { id: 'kritisch', name: 'Kritischer Treffer', how: 'Eine Critical Quest geschafft', v: s => s.critical, goal: 1 },
  { id: 'jaeger', name: 'Dämonenjäger', how: 'Ersten Wochenboss besiegt', v: s => s.bosses, goal: 1 },
  { id: 'zehn', name: 'Bezwinger der Zehn', how: '10 Wochenbosse besiegt', v: s => s.bosses, goal: 10 },
  { id: 'morgen', name: 'Morgenklinge', how: 'Training vor 7 Uhr begonnen', v: s => s.early, goal: 1 },
  { id: 'nacht', name: 'Nachtwandler', how: 'Training nach 22 Uhr', v: s => s.late, goal: 1 },
  { id: 'legende', name: 'Legende', how: 'S-Rang erreicht', v: s => s.rank >= 5 ? 1 : 0, goal: 1 }
];
const titleName = (id) => { const t = TITLES.find(x => x.id === id); return t ? t.name : ''; };
function equippedTitle() {
  const id = S.settings.title;
  if (id && S.game.titles.includes(id)) return titleName(id);
  const last = S.game.titles[S.game.titles.length - 1];
  return last ? titleName(last) : '';
}
function checkTitles() {
  const st = titleStats();
  const fresh = TITLES.filter(t => t.v(st) >= t.goal && !S.game.titles.includes(t.id));
  if (!fresh.length) return;
  S.game.titles = S.game.titles.concat(fresh.map(t => t.id)); save('game');
  if (UI.tab === 'quests') renderView();
  if (fresh.length === 1) systemPop('TITEL ERHALTEN', `„${fresh[0].name}“ · ${fresh[0].how}`, true);
  else systemPop('TITEL ERHALTEN', `${fresh.length} neue Titel freigeschaltet`, true);
}
function titlesHTML() {
  const st = titleStats(); const eq = equippedTitle();
  const items = TITLES.map(t => {
    const has = S.game.titles.includes(t.id); const v = t.v(st); const f = t.fmt || fmtN;
    const on = has && eq === t.name;
    return has
      ? `<button type="button" class="title-chip got${on ? ' on' : ''}" data-a="equip-title" data-id="${t.id}" aria-pressed="${on}"><b>${esc(t.name)}</b><small>${esc(t.how)}</small></button>`
      : `<div class="title-chip"><b>${esc(t.name)}</b><small>${esc(t.how)}</small><span class="title-prog"><i style="width:${(clamp(v / t.goal, 0, 1) * 100).toFixed(0)}%"></i></span><small class="mono">${f(Math.min(v, t.goal))} / ${f(t.goal)}</small></div>`;
  }).join('');
  return `<div class="section-heading"><h2>Titel</h2><span class="mono">${S.game.titles.length} / ${TITLES.length}</span></div>
    <p class="small muted" style="margin:-4px 0 10px">Tippe auf einen freigeschalteten Titel, um ihn in deinem Profil zu tragen.</p>
    <div class="title-grid">${items}</div>`;
}
function equipTitle(el) { S.settings.title = el.dataset.id; save('settings'); renderView(); toast(`Titel „${titleName(el.dataset.id)}“ angelegt.`); }

/* =========================================================
   9. Trainingskalender
   ========================================================= */
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function dayVolumes() {
  const m = new Map();
  S.workouts.forEach(w => { const k = dayKey(w.end); const o = m.get(k) || { vol: 0, ids: [] }; o.vol += workoutVolume(w) || 1; o.ids.push(w.id); m.set(k, o); });
  return m;
}
function calCell(k, dv, max, cls) {
  const o = dv.get(k); const lvl = o ? Math.max(1, heatLevel(o.vol, max)) : 0;
  const label = fromKey(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' }) + (o ? `: ${o.ids.length} ${o.ids.length === 1 ? 'Training' : 'Trainings'}` : '');
  return o ? `<button type="button" class="${cls} c${lvl}${k === todayKey() ? ' today' : ''}" data-a="cal-day" data-k="${k}" aria-label="${esc(label)}"></button>`
    : `<span class="${cls}${k === todayKey() ? ' today' : ''}" aria-label="${esc(label)}"></span>`;
}
/** Kompakte Ansicht für die Übersicht: die letzten 18 Wochen */
function calendarCardHTML() {
  const dv = dayVolumes(); const max = Math.max(0, ...Array.from(dv.values()).map(o => o.vol));
  const weeks = 18; const start = addDays(startOfWeek(Date.now()), -7 * (weeks - 1));
  const today = startOfDay(Date.now());
  let cols = '';
  for (let wi = 0; wi < weeks; wi++) {
    let col = '';
    for (let d = 0; d < 7; d++) { const dt = addDays(start, wi * 7 + d); col += dt > today ? '<span class="hm future"></span>' : calCell(dayKey(dt), dv, max, 'hm'); }
    cols += `<div class="hm-col">${col}</div>`;
  }
  const y = new Date().getFullYear();
  const yearDays = Array.from(dv.keys()).filter(k => k.startsWith(y + '-')).length;
  return `<div class="card cal-card"><div class="week-head"><strong>Trainingskalender</strong><span>${yearDays} ${yearDays === 1 ? 'TAG' : 'TAGE'} IN ${y}</span></div>
    <div class="hm-grid" role="group" aria-label="Trainingstage der letzten ${weeks} Wochen">${cols}</div>
    <div class="cal-foot"><span class="hm-legend">Weniger <i class="hm"></i><i class="hm c1"></i><i class="hm c2"></i><i class="hm c3"></i><i class="hm c4"></i> Mehr</span>
      <button class="linkbtn" data-a="open-calendar">Ganzes Jahr ›</button></div></div>`;
}
let calYear = new Date().getFullYear();
function yearCalendarHTML() {
  const dv = dayVolumes(); const max = Math.max(0, ...Array.from(dv.values()).map(o => o.vol));
  const y = calYear; const today = startOfDay(Date.now());
  const ws = S.workouts.filter(w => new Date(w.end).getFullYear() === y);
  const days = Array.from(dv.keys()).filter(k => k.startsWith(y + '-')).sort();
  let best = 0, run = 0, prev = null;
  days.forEach(k => { const t = fromKey(k); run = prev && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
  const vol = ws.reduce((s, w) => s + workoutVolume(w), 0);
  const months = MONTHS.map((mn, mi) => {
    const first = new Date(y, mi, 1); const n = new Date(y, mi + 1, 0).getDate(); const off = (first.getDay() + 6) % 7;
    let cells = '<span class="mc-blank"></span>'.repeat(off);
    for (let d = 1; d <= n; d++) { const dt = new Date(y, mi, d); cells += dt > today ? '<span class="mc future"></span>' : calCell(dayKey(dt), dv, max, 'mc'); }
    const cnt = days.filter(k => k.startsWith(`${y}-${pad(mi + 1)}`)).length;
    return `<div class="month"><div class="month-h"><b>${mn.slice(0, 3)}</b><span>${cnt || ''}</span></div><div class="month-g">${cells}</div></div>`;
  }).join('');
  const minY = S.workouts.length ? Math.min(...S.workouts.map(w => new Date(w.end).getFullYear())) : y;
  return `<div class="cal-nav"><button class="mini-btn" data-a="cal-year" data-v="-1" aria-label="Vorheriges Jahr"${y <= minY ? ' disabled' : ''}>‹</button><b class="cal-year">${y}</b><button class="mini-btn" data-a="cal-year" data-v="1" aria-label="Nächstes Jahr"${y >= new Date().getFullYear() ? ' disabled' : ''}>›</button></div>
    <div class="kv"><div><span>Trainingstage</span><b>${days.length}</b></div><div><span>Einheiten</span><b>${ws.length}</b></div><div><span>Volumen</span><b>${fmtVol(vol)}</b></div><div><span>Längste Serie</span><b>${best} ${best === 1 ? 'Tag' : 'Tage'}</b></div></div>
    <div class="year-grid">${months}</div>
    <p class="small muted center" style="margin:0">Tippe auf einen leuchtenden Tag, um das Training zu öffnen. Je heller, desto mehr Volumen.</p>`;
}
function openCalendar() { calYear = new Date().getFullYear(); openSheet({ id: 'calendar', eyebrow: 'Jahresübersicht', title: 'Trainingskalender', body: yearCalendarHTML() }); }
function calendarDay(el) {
  const ids = S.workouts.filter(w => dayKey(w.end) === el.dataset.k).map(w => w.id);
  if (ids.length) openWorkout(ids[ids.length - 1]);
}
function shiftCalYear(el) { calYear += +el.dataset.v; const sh = findSheet('calendar'); if (sh) sh.set(yearCalendarHTML()); }

/* =========================================================
   Aufwärm-Notiz: erste Übung je Hauptmuskel im laufenden Training
   ========================================================= */
const WARMUP_PCT = 0.65;
function warmupHTML(it, idx) {
  if (!S.active) return '';
  const prim = itemInfo(it.exId, it.variantId).primary;
  if (!prim.length) return '';
  const earlier = S.active.items.slice(0, idx).some(o => itemInfo(o.exId, o.variantId).primary.some(m => prim.includes(m)));
  if (earlier) return '';
  const maxW = sessionsFor(exKey(it.exId, it.variantId)).reduce((m, s) => Math.max(m, s.maxW), 0);
  if (!(maxW > 0)) return '';
  const step = progStep(it.exId);
  const w = Math.round(maxW * WARMUP_PCT / step) * step;
  if (!(w >= step)) return '';
  return `<div class="warmup-note"><span aria-hidden="true">🔥</span> Mit <b>${fmtW(w)} kg</b> aufwärmen <span class="faint">· ca. 65 % deines Maximums (${fmtW(maxW)} kg)</span></div>`;
}

/* =========================================================
   Rangaufstieg als Vollbild-Szene
   ========================================================= */
function rankUpScene(rank, sub) {
  const old = $('#rankup'); if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'rankup'; el.className = 'rankup'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Rangaufstieg: ${rank.name}`);
  el.innerHTML = `<div class="ru-rays" aria-hidden="true"></div>
    <div class="ru-in"><p class="ru-k">[ SYSTEM ] · RANGAUFSTIEG</p>
      <img class="ru-img" src="${rankImg(rank)}" alt="">
      <p class="ru-t">RANK UP</p><p class="ru-r">${esc(rank.name)}</p>
      <p class="ru-s">${esc(sub)}</p><p class="ru-tap">Tippen zum Fortfahren</p></div>`;
  const close = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); };
  el.addEventListener('click', close);
  document.body.appendChild(el); void el.offsetWidth; el.classList.add('show');
  try { if (S.settings.sound) { unlockAudio(); beep(); } } catch (e) { /* ohne Ton */ }
  setTimeout(() => { if (el.isConnected) close(); }, 6000);
}

/* =========================================================
   Persönliche Rekorde je Übungsvariante
   ========================================================= */
function recordsFor(key) {
  const r = { maxW: null, maxR: null, best: null, vol: null, n: 0 };
  sessionsFor(key).forEach(s => {
    r.n++;
    s.sets.forEach(x => {
      if (x.w > 0 && (!r.maxW || x.w > r.maxW.w || (x.w === r.maxW.w && x.r > r.maxW.r))) r.maxW = { w: x.w, r: x.r, date: s.date };
      if (!r.maxR || x.r > r.maxR.r || (x.r === r.maxR.r && x.w > r.maxR.w)) r.maxR = { w: x.w, r: x.r, date: s.date };
    });
    if (s.best > 0 && (!r.best || s.best > r.best.v)) r.best = { v: s.best, w: s.bestSet.w, r: s.bestSet.r, date: s.date };
    if (s.vol > 0 && (!r.vol || s.vol > r.vol.v)) r.vol = { v: s.vol, date: s.date };
  });
  return r;
}
function recordsDetailHTML(key) {
  const r = recordsFor(key); if (!r.n) return '';
  const row = (k, v, sub) => `<div class="rec-row"><span class="rec-k">${k}</span><span class="rec-v">${v}</span><span class="rec-d">${sub}</span></div>`;
  return `<div class="label">Deine Rekorde</div><div class="rec-box">
    ${r.maxW ? row('Höchstes Gewicht', `${fmtW(r.maxW.w)} kg <small>× ${r.maxW.r}</small>`, fmtDateShort(r.maxW.date)) : ''}
    ${r.maxR ? row('Meiste Wiederholungen', `${r.maxR.r} <small>${r.maxR.w > 0 ? `mit ${fmtW(r.maxR.w)} kg` : 'Wdh.'}</small>`, fmtDateShort(r.maxR.date)) : ''}
    ${r.best ? row('Bestes gesch. 1RM', `${fmtW(r.best.v)} kg <small>${fmtW(r.best.w)} × ${r.best.r}</small>`, fmtDateShort(r.best.date)) : ''}
    ${r.vol ? row('Meistes Volumen', fmtVol(r.vol.v), fmtDateShort(r.vol.date)) : ''}</div>`;
}
let recShowAll = false;
function recordListHTML() {
  const keys = trainedKeys(); if (!keys.length) return '';
  const rows = keys.map(k => ({ k, r: recordsFor(k.key) })).sort((a, b) => a.k.label.localeCompare(b.k.label, 'de'));
  const shown = recShowAll ? rows : rows.slice(0, 8);
  const li = shown.map(({ k, r }) => {
    const [exId, vid] = k.key.split('|');
    const main = r.maxW ? `${fmtW(r.maxW.w)} kg × ${r.maxW.r}` : r.maxR ? `${r.maxR.r} Wdh.` : '–';
    const sub = r.best ? `1RM ${fmtW(r.best.v)} kg` : `${r.n} ${r.n === 1 ? 'Einheit' : 'Einheiten'}`;
    return `<button type="button" class="li rec-li" data-a="open-exercise" data-id="${esc(exId)}" data-vid="${esc(vid)}"><span class="meta"><b>${esc(k.label)}</b><span>${r.maxW ? fmtDateShort(r.maxW.date) : ''}</span></span><span class="end"><b>${main}</b><small>${sub}</small></span></button>`;
  }).join('');
  return `<div class="card-h"><h2>Rekordliste</h2><span class="mono tiny muted">${rows.length} ${rows.length === 1 ? "VARIANTE" : "VARIANTEN"}</span></div>
    <div class="rec-list">${li}</div>
    ${rows.length > 8 ? `<button class="linkbtn" data-a="rec-all" style="margin-top:8px">${recShowAll ? 'Weniger anzeigen' : `Alle ${rows.length} anzeigen`}</button>` : ''}`;
}

/* ---------- Hotfix iOS: nach dem Schließen der Tastatur bleiben fixierte Leisten
   (Tab-Leiste, Pause-Timer) manchmal verschoben. Ansicht dann neu ausrichten. ---------- */
function fixViewport() {
  setTimeout(() => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; // Tastatur noch offen
    const x = window.scrollX, y = window.scrollY;
    window.scrollTo(x, y + 1); window.scrollTo(x, y);
  }, 150);
}
document.addEventListener('focusout', fixViewport);
window.addEventListener('pageshow', fixViewport);
window.addEventListener('orientationchange', fixViewport);
document.addEventListener('visibilitychange', () => { if (!document.hidden) fixViewport(); });
if (window.visualViewport) {
  let lastH = window.visualViewport.height;
  window.visualViewport.addEventListener('resize', () => {
    const h = window.visualViewport.height;
    if (h > lastH + 80) fixViewport(); // Tastatur ging zu
    lastH = h;
  });
}
