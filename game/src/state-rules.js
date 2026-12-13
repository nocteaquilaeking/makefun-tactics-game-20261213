// state-rules.js — battle state, hit/damage model with named modifiers, win/lose
import { HEROES, ENEMIES, TERRAIN, DIFFICULTIES } from './data-classes.js';
import { MAPS, HERO_SPAWNS } from './maps-campaign.js';
import { tileAt, dist, isFlanking, hasLineOfSight } from './pathfinding-los.js';

let seed = 1;
export function setSeed(s) { seed = s >>> 0 || 1; }
export function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export function rollInt(lo, hi) { return lo + Math.floor(rand() * (hi - lo + 1)); }

export function newBattle(mapIndex, difficulty = 1, carryHp = null) {
  const map = MAPS[mapIndex], diff = DIFFICULTIES[difficulty];
  const units = [];
  HEROES.forEach((h, i) => {
    const [x, y] = HERO_SPAWNS[i];
    units.push({ id: 'h' + i, side: 'hero', ...h, x, y, ap: 2, maxHp: h.hp,
      hp: carryHp && carryHp[i] > 0 ? Math.min(h.hp, carryHp[i] + 6) : h.hp,
      overwatch: false, marked: 0, burn: 0, acted: false });
  });
  map.foes.forEach(([kind, x, y], i) => {
    const e = ENEMIES[kind];
    const hp = Math.round(e.hp * diff.enemyHp);
    units.push({ id: 'e' + i, side: 'enemy', kind, ...e, x, y, ap: 2, maxHp: hp, hp,
      name: e.cls, overwatch: false, marked: 0, burn: 0, acted: false });
  });
  return { mapIndex, map, difficulty, grid: map.grid, units, turn: 1, phase: 'player',
    selectedId: 'h0', mode: 'move', smoke: [], log: [], floaters: [], bannerHeld: 0,
    kills: 0, shotsFired: 0, shotsHit: 0, result: null, hover: null, targetId: null,
    banner: map.brief, shake: 0 };
}
export function heroesAlive(s) { return s.units.filter(u => u.side === 'hero' && u.hp > 0); }
export function foesAlive(s) { return s.units.filter(u => u.side === 'enemy' && u.hp > 0); }
export function selected(s) { return s.units.find(u => u.id === s.selectedId) || null; }
export function turnOrder(s) {
  return s.units.filter(u => u.hp > 0).slice().sort((a, b) => b.init - a.init);
}
// The damage preview: every modifier named, so a miss always has a reason.
export function attackPreview(s, attacker, target, opts = {}) {
  const d = dist(attacker, target);
  const tTile = TERRAIN[tileAt(s, target.x, target.y)];
  const aTile = TERRAIN[tileAt(s, attacker.x, attacker.y)];
  const flank = isFlanking(s, attacker, target);
  const parts = [['base', 75]];
  if (flank) parts.push(['FLANK', 15]);
  if (aTile.hit) parts.push(['high ground', aTile.hit]);
  const cover = flank ? 0 : (opts.aimed ? Math.floor(tTile.cover / 2) : tTile.cover);
  if (cover) parts.push([tTile.name + ' cover', -cover]);
  if (flank && tTile.cover) parts.push(['cover negated', 0]);
  if (target.marked > 0) parts.push(['MARKED prey', 15]);
  if (opts.aimed) parts.push(['aimed bolt', 30]);
  if (opts.overwatch) parts.push(['overwatch shot', -10]);
  if (d > 4) parts.push(['long range', -(d - 4) * 5]);
  const hit = Math.max(5, Math.min(98, parts.reduce((n, p) => n + p[1], 0)));
  const crit = 10 + (target.marked > 0 ? 25 : 0) + (flank ? 10 : 0);
  const bonus = (opts.aimed ? 4 : 0);
  const dmgLo = Math.max(1, attacker.dmg[0] + bonus - target.armor);
  const dmgHi = Math.max(1, attacker.dmg[1] + bonus - target.armor);
  return { hit, crit, dmgLo, dmgHi, parts, flank, dist: d,
    inRange: d >= attacker.rMin && d <= attacker.rMax,
    los: d <= 1 || hasLineOfSight(s, attacker, target) };
}
export function resolveAttack(s, attacker, target, opts = {}) {
  const pv = attackPreview(s, attacker, target, opts);
  const roll = Math.floor(rand() * 100) + 1;
  s.shotsFired++;
  if (roll > pv.hit) {
    const worst = pv.parts.filter(p => p[1] < 0).sort((a, b) => a[1] - b[1])[0];
    const why = worst ? worst[0] + ' ' + worst[1] : 'a clean dodge';
    return { hit: false, roll, pv, text: `MISS — ${why} (rolled ${roll} vs ${pv.hit}%)` };
  }
  s.shotsHit++;
  const crit = Math.floor(rand() * 100) + 1 <= pv.crit;
  let dmg = rollInt(attacker.dmg[0], attacker.dmg[1]) + (opts.aimed ? 4 : 0);
  if (crit) dmg = Math.round(dmg * 1.5);
  dmg = Math.max(1, dmg - target.armor);
  if (attacker.side === 'enemy') dmg = Math.max(1, Math.round(dmg * DIFFICULTIES[s.difficulty].enemyDmg));
  target.hp -= dmg;
  if (attacker.cls === 'Pyre') target.burn = 2;
  if (target.hp <= 0 && target.side === 'enemy') s.kills++;
  return { hit: true, crit, dmg, roll, pv,
    text: `${crit ? 'CRIT ' : ''}${dmg} dmg${target.hp <= 0 ? ' — DOWN!' : ''}` };
}
export function checkEnd(s) {
  if (heroesAlive(s).length === 0) { s.result = 'defeat'; return true; }
  const obj = s.map.objective;
  if (obj === 'rout' && foesAlive(s).length === 0) { s.result = 'victory'; return true; }
  if (obj === 'seize' && s.bannerHeld >= 1) { s.result = 'victory'; return true; }
  if (obj === 'survive' && s.turn > (s.map.surviveTurns || 6)) { s.result = 'victory'; return true; }
  return false;
}
export function medalFor(s) {
  if (s.result !== 'victory') return '—';
  const fallen = 6 - heroesAlive(s).length;
  if (s.turn <= s.map.par && fallen === 0) return 'GOLD';
  if (s.turn <= s.map.par + 2 && fallen <= 1) return 'SILVER';
  return 'BRONZE';
}
