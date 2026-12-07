/* KAIZEN – Muskelbilder je Muskelgruppe (Grafiken aus der bisherigen App) */
'use strict';

const DELTS = ['frontDelt', 'sideDelt', 'rearDelt'];
const MUSCLE_ART = {
  chest: 'torso-chest', shoulders: 'torso-shoulders', frontDelt: 'arm-front-shoulder', sideDelt: 'torso-shoulders', rearDelt: 'arm-rear-shoulder',
  biceps: 'arm-biceps', triceps: 'arm-triceps', forearms: 'arm-forearms',
  abs: 'torso-abs', obliques: 'torso-obliques', upperBack: 'torso-upper-back', lats: 'torso-lats', lowerBack: 'torso-lower-back',
  glutes: 'lower-glutes', quads: 'lower-quads', hamstrings: 'lower-hamstrings', adductors: 'lower-adductors', calves: 'lower-calves'
};
const muscleImg = (m) => `assets/muscles/${MUSCLE_ART[m] || 'torso-chest'}.webp`;

/** Allgemeine „Schultern“ zählen für alle drei Deltamuskel-Anteile. */
function withShoulders(list) {
  return list.includes('shoulders') ? list.concat(DELTS) : list;
}

/**
 * Kachel mit Muskelbild.
 * o.level 0–4 (Trainingsintensität), o.value Zusatzzeile, o.role 'p' | 's' (Haupt/unterstützend),
 * o.selected, o.interactive (antippbar über data-a="map-sel")
 */
function muscleTile(m, o) {
  const opt = o || {};
  const name = MUSCLES[m] || m;
  const kind = (MUSCLE_ART[m] || 'torso').split('-')[0];
  const lvl = opt.level == null ? '' : ` lvl-${opt.level}`;
  const role = opt.role ? ` role-${opt.role}` : '';
  const meter = opt.level == null ? '' : `<span class="mtile-meter" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= opt.level ? ' class="on"' : ''}></i>`).join('')}</span>`;
  const badge = opt.role ? `<span class="mtile-badge">${opt.role === 'p' ? 'Haupt' : 'Hilfe'}</span>` : '';
  const inner = `${badge}<span class="mtile-art ${kind}"><img src="${muscleImg(m)}" alt="" loading="lazy" decoding="async"></span>
    <span class="mtile-name">${name}</span>${opt.value ? `<span class="mtile-val">${opt.value}</span>` : ''}${meter}`;
  return opt.interactive
    ? `<button type="button" class="mtile${lvl}${role}${opt.selected ? ' sel' : ''}" data-a="map-sel" data-m="${m}" aria-pressed="${!!opt.selected}">${inner}</button>`
    : `<div class="mtile${lvl}${role}">${inner}</div>`;
}
