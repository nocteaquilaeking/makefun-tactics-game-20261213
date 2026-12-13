// pathfinding-los.js — Dijkstra move ranges, line of sight, flanking geometry
import { TERRAIN } from './data-classes.js';
export const W = 12, H = 9;
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function tileAt(state, x, y) { return state.grid[y][x]; }
export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
// Dijkstra over terrain move costs; occupied tiles block, cliffs block.
export function moveRange(state, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const open = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = TERRAIN[tileAt(state, x, y)];
      if (t.move >= 99) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ !== unit) continue;
      const cost = cur.cost + t.move;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || best.get(k).cost > cost) {
        best.set(k, { x, y, cost, from: key(cur.x, cur.y) });
        open.push({ x, y, cost });
      }
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}
export function pathTo(range, x, y) {
  const path = []; let k = key(x, y);
  while (k && range.has(k)) { const n = range.get(k); path.unshift([n.x, n.y]); k = n.from; }
  return path;
}
// Bresenham LOS: cliffs and smoke block; endpoints never block.
export function hasLineOfSight(state, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === b.x && y === b.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === b.x && y === b.y) break;
    if (tileAt(state, x, y) === '#') return false;
    if (state.smoke.some(s => s.x === x && s.y === y)) return false;
  }
  return true;
}
// Flanked = attacker is opposite an ally of theirs relative to the target,
// or the target's cover faces away (attacker adjacent on the open side).
export function isFlanking(state, attacker, target) {
  if (dist(attacker, target) > 2) return false;
  return state.units.some(u => u.hp > 0 && u.side === attacker.side && u !== attacker &&
    dist(u, target) === 1 &&
    Math.sign(u.x - target.x) === -Math.sign(attacker.x - target.x) &&
    Math.sign(u.y - target.y) === -Math.sign(attacker.y - target.y) &&
    (u.x !== target.x || u.y !== target.y));
}
