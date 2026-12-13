// enemy-ai.js — enemy turns: seek cover, focus marked/weak heroes, respect overwatch lanes
import { moveRange, dist, tileAt } from './pathfinding-los.js';
import { TERRAIN } from './data-classes.js';
import { attackPreview, resolveAttack, heroesAlive } from './state-rules.js';

// Returns a list of action closures the main loop plays back one by one,
// so the enemy turn resolves cleanly on screen instead of teleporting.
export function planEnemyTurn(s, hooks) {
  const steps = [];
  const foes = s.units.filter(u => u.side === 'enemy' && u.hp > 0)
    .sort((a, b) => b.init - a.init);
  for (const foe of foes) {
    steps.push(() => { foe.ap = 2; });
    for (let action = 0; action < 2; action++) {
      steps.push(() => enemyAction(s, foe, hooks));
    }
  }
  return steps;
}
function bestTarget(s, foe) {
  let best = null, bestScore = -1e9;
  for (const h of heroesAlive(s)) {
    const pv = attackPreview(s, foe, h);
    if (!pv.inRange || !pv.los) continue;
    const score = pv.hit + (h.hp <= pv.dmgHi ? 60 : 0) - h.hp + (h.cls === 'Mender' ? 12 : 0);
    if (score > bestScore) { bestScore = score; best = h; }
  }
  return best;
}
function enemyAction(s, foe, hooks) {
  if (foe.hp <= 0 || foe.ap <= 0 || s.result) return;
  const target = bestTarget(s, foe);
  if (target) {
    foe.ap--;
    const r = resolveAttack(s, foe, target);
    hooks.onAttack(foe, target, r);
    return;
  }
  // Move: tile that brings a hero into range, prefers cover, avoids ember/river.
  const range = moveRange(s, foe);
  let bestTile = null, bestScore = -1e9;
  for (const t of range.values()) {
    const terr = TERRAIN[tileAt(s, t.x, t.y)];
    let score = terr.cover * 0.6 - (tileAt(s, t.x, t.y) === 'E' ? 50 : 0)
      - (tileAt(s, t.x, t.y) === 'W' ? 15 : 0) - t.cost;
    const ghost = { ...foe, x: t.x, y: t.y };
    for (const h of heroesAlive(s)) {
      const d = dist(ghost, h);
      if (d >= foe.rMin && d <= foe.rMax) score += 40;
      score -= Math.min(20, d) * 1.5;
    }
    if (score > bestScore) { bestScore = score; bestTile = t; }
  }
  if (bestTile) {
    foe.ap--;
    const from = { x: foe.x, y: foe.y };
    foe.x = bestTile.x; foe.y = bestTile.y;
    hooks.onMove(foe, from, bestTile);
    hooks.overwatchCheck(foe);
  } else foe.ap = 0;
}
