// main.js — Ironbloom Tactics game flow: select, move, attack, specials, enemy phase
import { newBattle, selected, attackPreview, resolveAttack, checkEnd, medalFor, setSeed, heroesAlive, foesAlive } from './state-rules.js';
import { moveRange, pathTo, unitAt, dist, tileAt, key, inBoard } from './pathfinding-los.js';
import { planEnemyTurn } from './enemy-ai.js';
import { drawBackground, drawInitiativeBar, drawBoard, tileCenter } from './render-board.js';
import { drawPanels, drawCampaign, drawDebrief } from './panels-hud.js';
import { bindInput, tileFromPos, buttonFromPos } from './input-controls.js';
import { OBJECTIVE_TEXT } from './maps-campaign.js';
import { sfx } from './audio-synth.js';
import { applyShotScene } from './shots-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
setSeed(Number(params.get('seed') || 7));
const ui = { screen: 'campaign', mapIndex: 0, difficulty: 1, medals: Array(8).fill(null),
  carryHp: null, moveTiles: null, targets: [], path: null };
let s = newBattle(0, 1);
s.objectiveLine = OBJECTIVE_TEXT[s.map.objective];

function log(text) { s.log.push(text); if (s.log.length > 30) s.log.shift();
  document.getElementById('status').textContent = text; }
function floater(unit, text, color = '#ffd76a') {
  const [x, y] = tileCenter(unit.x, unit.y);
  s.floaters.push({ x, y: y - 52, text, color, life: 70 });
}
function startMap(i) {
  ui.mapIndex = i;
  s = newBattle(i, ui.difficulty, ui.carryHp);
  s.objectiveLine = OBJECTIVE_TEXT[s.map.objective];
  ui.screen = 'battle';
  log(`— ${s.map.name} · Turn 1 · ${s.objectiveLine}`);
  log(s.map.brief);
  refresh();
}
function refresh() {
  const sel = selected(s);
  ui.moveTiles = (sel && sel.side === 'hero' && sel.ap > 0 && s.phase === 'player' && !s.result)
    ? moveRange(s, sel) : null;
  ui.targets = (sel && sel.side === 'hero' && sel.ap > 0 && s.phase === 'player')
    ? foesAlive(s).filter(f => { const pv = attackPreview(s, sel, f); return pv.inRange && pv.los; })
    : [];
  if (s.targetId && !foesAlive(s).some(f => f.id === s.targetId)) s.targetId = null;
}
function afterAction(unit) {
  if (checkEnd(s)) return finishBattle();
  if (unit && unit.ap <= 0) {
    const next = heroesAlive(s).find(h => h.ap > 0);
    if (next) { s.selectedId = next.id; s.mode = 'move'; }
  }
  refresh();
}
function finishBattle() {
  ui.screen = 'debrief';
  if (s.result === 'victory') {
    sfx.victory();
    const m = medalFor(s);
    const rank = { BRONZE: 1, SILVER: 2, GOLD: 3 };
    if (!ui.medals[s.mapIndex] || rank[m] > rank[ui.medals[s.mapIndex]]) ui.medals[s.mapIndex] = m;
    ui.carryHp = s.units.filter(u => u.side === 'hero').map(u => u.hp > 0 ? u.hp : Math.floor(u.maxHp / 2));
    log(`VICTORY — ${m} medal in ${s.turn} turns (par ${s.map.par}).`);
  } else { sfx.defeat(); log('DEFEAT — the squad falls.'); }
}
function doAttack(attacker, target, opts = {}) {
  attacker.ap--;
  sfx.shoot();
  const r = resolveAttack(s, attacker, target, opts);
  const who = attacker.side === 'hero' ? attacker.name : attacker.cls;
  log(`${who} → ${target.side === 'hero' ? target.name : target.cls}: ${r.text}`);
  floater(target, r.hit ? (r.crit ? 'CRIT ' : '') + '-' + r.dmg : 'MISS', r.hit ? '#ff9a8a' : '#a8c8ff');
  if (r.hit) { s.shake = r.crit ? 7 : 4; r.crit ? sfx.crit() : sfx.hit(); } else sfx.miss();
  if (target.hp <= 0) floater(target, 'DOWN!', '#ffd76a');
  return r;
}
function overwatchCheck(mover) {
  for (const h of heroesAlive(s)) {
    if (!h.overwatch || mover.hp <= 0) continue;
    const pv = attackPreview(s, h, mover, { overwatch: true });
    if (pv.inRange && pv.los) {
      h.overwatch = false;
      log(`👁 ${h.name} overwatch fires!`);
      const keepAp = h.ap; doAttack(h, mover, { overwatch: true }); h.ap = keepAp;
    }
  }
}
function doMove(unit, tile) {
  unit.ap--;
  unit.x = tile.x; unit.y = tile.y;
  sfx.move();
  log(`${unit.name} moves to ${tileAt(s, tile.x, tile.y) === 'F' ? 'pinewood cover' :
    tileAt(s, tile.x, tile.y) === 'H' ? 'high ground' :
    tileAt(s, tile.x, tile.y) === 'B' ? 'the BANNER ⚑' : 'new ground'} (${unit.ap} AP left).`);
  afterAction(unit);
}
function doSpecial(sel, tile, unit) {
  const cls = sel.cls;
  if (cls === 'Vanguard' && unit && unit.side === 'enemy' && dist(sel, unit) === 1) {
    sel.ap--; sfx.push();
    const dx = Math.sign(unit.x - sel.x), dy = Math.sign(unit.y - sel.y);
    const nx = unit.x + dx, ny = unit.y + dy;
    unit.hp -= 3; floater(unit, 'PUSH -3', '#ffd76a');
    if (inBoard(nx, ny) && tileAt(s, nx, ny) !== '#' && !unitAt(s, nx, ny)) {
      unit.x = nx; unit.y = ny;
      const t = tileAt(s, nx, ny);
      log(`🛡 Bram SHIELD PUSHES ${unit.cls} into ${t === 'E' ? 'the EMBER BED 🔥' : t === 'W' ? 'the river 🌊' : 'the open'}!`);
      if (t === 'E') { unit.hp -= 4; unit.burn = 2; floater(unit, 'BURN -4', '#ff8a2a'); }
    } else log(`🛡 Bram slams ${unit.cls} against the wall — no room to push.`);
    if (unit.hp <= 0) { s.kills++; floater(unit, 'DOWN!', '#ffd76a'); }
    return afterAction(sel);
  }
  if (cls === 'Lancer' && unit && unit.side === 'enemy') {
    const pv = attackPreview(s, sel, unit);
    if (!pv.inRange) return log('Sera: target out of spear reach (1-2).');
    const behind = unitAt(s, unit.x + Math.sign(unit.x - sel.x), unit.y + Math.sign(unit.y - sel.y));
    doAttack(sel, unit);
    if (behind && behind.side === 'enemy' && behind.hp > 0) {
      behind.hp -= 5; floater(behind, 'PIERCE -5', '#7fd4c1');
      log(`Sera's spear pierces through into ${behind.cls} (-5).`);
      if (behind.hp <= 0) s.kills++;
    }
    return afterAction(sel);
  }
  if (cls === 'Arbalist' && unit && unit.side === 'enemy') {
    const pv = attackPreview(s, sel, unit, { aimed: true });
    if (!pv.inRange || !pv.los) return log('Wren: no aimed shot — need range 3-6 and a clear lane.');
    doAttack(sel, unit, { aimed: true });
    return afterAction(sel);
  }
  if (cls === 'Pyre' && tile && dist(sel, tile) <= 4) {
    sel.ap--; s.smoke.push({ x: tile.x, y: tile.y, turns: 2 }); sfx.miss();
    log(`Odile throws SMOKE on (${tile.x},${tile.y}) — enemy sight lines blocked 2 turns.`);
    return afterAction(sel);
  }
  if (cls === 'Mender' && unit && unit.side === 'hero' && dist(sel, unit) <= 3) {
    sel.ap--; unit.hp = Math.min(unit.maxHp, unit.hp + 9); unit.burn = 0; sfx.heal();
    floater(unit, '+9 HP', '#7fe07f');
    log(`Tomas sutures ${unit.name} (+9 HP, burn cleansed).`);
    return afterAction(sel);
  }
  if (cls === 'Shade' && unit && unit.side === 'enemy' && dist(sel, unit) <= 4) {
    sel.ap--; unit.marked = 2; sfx.select();
    floater(unit, '◎ MARKED', '#ff5040');
    log(`Ilya MARKS ${unit.cls} — allies +15 hit, +25% crit vs it for 2 turns.`);
    return afterAction(sel);
  }
  log(sel.name + ': ' + sel.special + ' needs a valid target — ' + sel.specialDesc);
}

// ---- turn flow -------------------------------------------------------------
function endPlayerTurn() {
  if (s.phase !== 'player' || s.result) return;
  // end-of-turn terrain + status ticks for heroes
  for (const h of heroesAlive(s)) {
    const t = tileAt(s, h.x, h.y);
    if (t === 'E') { h.hp -= 4; floater(h, 'BURN -4', '#ff8a2a'); log(`${h.name} stands in embers (-4).`); }
    if (t === 'T') h.hp = Math.min(h.maxHp, h.hp + 3);
    if (h.burn > 0) { h.hp -= 2; h.burn--; floater(h, 'burn -2', '#ff8a2a'); }
  }
  const onBanner = heroesAlive(s).some(h => tileAt(s, h.x, h.y) === 'B');
  s.bannerHeld = onBanner ? s.bannerHeld + 1 : 0;
  if (checkEnd(s)) return finishBattle();
  s.phase = 'enemy'; ui.moveTiles = null; ui.targets = [];
  log(`— Enemy turn ${s.turn}: ${foesAlive(s).length} foes move…`);
  const hooks = {
    onAttack: (foe, target, r) => {
      log(`${foe.cls} → ${target.name}: ${r.text}`);
      floater(target, r.hit ? '-' + r.dmg : 'MISS', r.hit ? '#ff9a8a' : '#a8c8ff');
      if (r.hit) { s.shake = 4; sfx.hit(); } else sfx.miss();
    },
    onMove: (foe) => { /* movement itself is the feedback */ },
    overwatchCheck,
  };
  const steps = planEnemyTurn(s, hooks);
  let i = 0;
  const tick = () => {
    if (s.result) return;
    if (i < steps.length) { steps[i++](); if (checkEnd(s)) return finishBattle(); setTimeout(tick, 340); }
    else startPlayerTurn();
  };
  setTimeout(tick, 420);
}
function startPlayerTurn() {
  for (const f of foesAlive(s)) {
    const t = tileAt(s, f.x, f.y);
    if (t === 'E') { f.hp -= 4; floater(f, 'BURN -4', '#ff8a2a'); if (f.hp <= 0) s.kills++; }
    if (f.burn > 0) { f.hp -= 2; f.burn--; if (f.hp <= 0) s.kills++; }
    if (f.marked > 0) f.marked--;
  }
  s.smoke = s.smoke.filter(sm => --sm.turns > 0);
  if (checkEnd(s)) return finishBattle();
  s.turn++; s.phase = 'player';
  for (const h of heroesAlive(s)) { h.ap = 2; }
  const first = heroesAlive(s)[0];
  if (first) s.selectedId = first.id;
  s.mode = 'move';
  log(`— Turn ${s.turn} · your move. Par ${s.map.par}.`);
  refresh();
}
// ---- input -----------------------------------------------------------------
function onClick(pos) {
  if (ui.screen === 'campaign') {
    const [x, y] = pos;
    for (let i = 0; i < 8; i++) {
      const cx = 190 + (i % 4) * 230, cy = 210 + Math.floor(i / 4) * 170;
      if (x >= cx && x <= cx + 210 && y >= cy && y <= cy + 140) { ui.mapIndex = i; sfx.select(); return; }
    }
    if (y > 585 && y < 625) { ui.difficulty = (ui.difficulty + 1) % 3; sfx.select(); return; }
    if (y > 630) startMap(ui.mapIndex);
    return;
  }
  if (ui.screen === 'debrief') return;
  const btn = buttonFromPos(pos);
  const sel = selected(s);
  if (btn) {
    if (btn.id === 'endturn') return endPlayerTurn();
    if (btn.id === 'restart') return startMap(ui.mapIndex);
    if (btn.id === 'campaign') { ui.screen = 'campaign'; return; }
    if (!sel || s.phase !== 'player') return;
    if (btn.id === 'attack') { s.mode = 'attack'; log(sel.name + ': click a red-bracketed foe.'); }
    if (btn.id === 'special') { s.mode = 'special'; log(sel.name + ' — ' + sel.special + ': ' + sel.specialDesc); }
    if (btn.id === 'overwatch' && sel.ap > 0) {
      sel.ap--; sel.overwatch = true; sfx.select();
      log(`👁 ${sel.name} on OVERWATCH — will fire at the first foe moving in range ${sel.rMin}-${sel.rMax}.`);
      afterAction(sel);
    }
    if (btn.id === 'wait') { sel.ap = 0; log(sel.name + ' holds position.'); afterAction(sel); }
    return;
  }
  const tile = tileFromPos(pos);
  if (!tile || s.phase !== 'player' || s.result) return;
  const unit = unitAt(s, tile.x, tile.y);
  if (unit && unit.side === 'hero' && s.mode !== 'special') {
    s.selectedId = unit.id; s.mode = 'move'; sfx.select(); refresh(); return;
  }
  if (!sel || sel.ap <= 0) return;
  if (s.mode === 'special') return doSpecial(sel, tile, unit);
  if (unit && unit.side === 'enemy') {
    s.targetId = unit.id;
    const pv = attackPreview(s, sel, unit);
    if (pv.inRange && pv.los) { doAttack(sel, unit); afterAction(sel); }
    else log(`${sel.name} can't hit ${unit.cls}: ${!pv.los ? 'no line of sight (smoke/cliff)' :
      pv.dist < sel.rMin ? 'too close — dead zone under range ' + sel.rMin :
      'out of range ' + pv.dist + ' > ' + sel.rMax}. Preview shows why.`);
    refresh(); return;
  }
  if (ui.moveTiles && ui.moveTiles.has(key(tile.x, tile.y))) doMove(sel, tile);
}
function onHover(pos) {
  if (ui.screen !== 'battle') return;
  const tile = tileFromPos(pos);
  ui.path = null;
  if (!tile) return;
  const unit = unitAt(s, tile.x, tile.y);
  if (unit && unit.side === 'enemy') s.targetId = unit.id;
  if (ui.moveTiles && ui.moveTiles.has(key(tile.x, tile.y))) {
    const sel = selected(s);
    ui.path = [[sel.x, sel.y], ...pathTo(ui.moveTiles, tile.x, tile.y)];
  }
}
function onKey(ev) {
  if (ui.screen === 'campaign') { if (ev.key === 'Enter') startMap(ui.mapIndex); return; }
  if (ui.screen === 'debrief') {
    if (ev.key === 'Enter') startMap(s.result === 'victory' && s.mapIndex < 7 ? s.mapIndex + 1 : s.mapIndex);
    if (ev.key.toLowerCase() === 'c') ui.screen = 'campaign';
    return;
  }
  const sel = selected(s);
  if (ev.key === ' ') { ev.preventDefault(); endPlayerTurn(); }
  else if (ev.key === 'Tab') { ev.preventDefault();
    const ready = heroesAlive(s).filter(h => h.ap > 0);
    const idx = ready.findIndex(h => h.id === s.selectedId);
    const next = ready[(idx + 1) % ready.length];
    if (next) { s.selectedId = next.id; s.mode = 'move'; refresh(); } }
  else if (ev.key === '1') s.mode = 'attack';
  else if (ev.key === '2') s.mode = 'special';
  else if (ev.key === '3' && sel && sel.ap > 0) {
    sel.ap--; sel.overwatch = true; log(`👁 ${sel.name} on OVERWATCH.`); afterAction(sel); }
  else if (ev.key.toLowerCase() === 'c') ui.screen = 'campaign';
}
// ---- render loop -------------------------------------------------------------
function frame() {
  s.shake = Math.max(0, s.shake - 0.6);
  s.floaters = s.floaters.filter(f => { f.y -= 0.7; return --f.life > 0; });
  drawBackground(ctx, s);
  drawInitiativeBar(ctx, s);
  drawBoard(ctx, s, ui);
  drawPanels(ctx, s, ui);
  if (ui.screen === 'campaign') drawCampaign(ctx, s, ui);
  if (ui.screen === 'debrief') drawDebrief(ctx, s, ui);
  requestAnimationFrame(frame);
}
bindInput(canvas, { click: onClick, hover: onHover, key: onKey });
const shot = params.get('shot');
if (shot) {
  const built = applyShotScene(shot, { startMap, ui, getState: () => s, log, refresh });
  if (built) { s = built; s.objectiveLine = OBJECTIVE_TEXT[s.map.objective]; refresh(); }
} else {
  startMap(0); ui.screen = 'campaign';
}
frame();
