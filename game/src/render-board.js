// render-board.js — painted battlefield: terrain, overlays, initiative bar
import { TERRAIN } from './data-classes.js';
import { W, H, key } from './pathfinding-los.js';
import { turnOrder } from './state-rules.js';
import { drawUnit } from './render-units.js';

export const L = { bx: 24, by: 104, tile: 64, px: 808, pw: 448 };
export const tileCenter = (x, y) => [L.bx + x * L.tile + 32, L.by + y * L.tile + 32];
function hash(x, y, n) { let h = (x * 374761393 + y * 668265263 + n * 974634) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }
const TILE_FILL = { '.':['#5d7a3a','#547034'], F:['#3d5c2e','#355128'], H:['#8a7a4e','#7d6e45'],
  R:['#6e6257','#63584d'], W:['#2e6b8a','#28607c'], E:['#4a2c1d','#42271a'], T:['#7a6a4a','#6e5f42'],
  '#':['#4c4c55','#43434c'], B:['#6e5a2e','#635228'] };

export function drawBackground(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#241a12'); g.addColorStop(0.5, '#1a130d'); g.addColorStop(1, '#120d09');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#f3d9a4'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('IRONBLOOM TACTICS', 24, 38);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#cbb27f';
  ctx.fillText(s.map.name + '   ·   Turn ' + s.turn + ' / par ' + s.map.par +
    '   ·   ' + (s.phase === 'player' ? 'YOUR TURN' : s.phase === 'enemy' ? 'ENEMY TURN' : ''), 24, 62);
  ctx.textAlign = 'right'; ctx.fillStyle = '#e8b34b'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(s.objectiveLine || '', 1256, 38);
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#cbb27f';
  ctx.fillText('8 maps · 6 classes · flank / overwatch / push combos', 1256, 62);
  ctx.textAlign = 'left';
}
export function drawInitiativeBar(ctx, s) {
  const order = turnOrder(s);
  ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#cbb27f';
  ctx.fillText('TURN ORDER', 24, 86);
  order.slice(0, 15).forEach((u, i) => {
    const x = 112 + i * 46, y = 70;
    ctx.fillStyle = u.side === 'hero' ? '#2c4a2c' : '#5a2620';
    if (u.id === s.selectedId) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; }
    else { ctx.strokeStyle = '#00000088'; ctx.lineWidth = 1; }
    ctx.beginPath(); ctx.roundRect(x, y, 42, 26, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(x + 11, y + 13, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(String(u.init), x + 22, y + 17);
    if (u.ap <= 0 && u.side === 'hero') { ctx.fillStyle = '#00000099'; ctx.fillRect(x, y, 42, 26); }
  });
}
function drawTerrainDecor(ctx, ch, x, y) {
  const [cx, cy] = tileCenter(x, y), px = L.bx + x * 64, py = L.by + y * 64;
  if (ch === 'F') for (let i = 0; i < 3; i++) {
    const tx = px + 14 + hash(x, y, i) * 36, ty = py + 16 + hash(y, x, i) * 30;
    ctx.fillStyle = '#1e3a1a'; ctx.beginPath();
    ctx.moveTo(tx, ty - 16); ctx.lineTo(tx - 10, ty + 8); ctx.lineTo(tx + 10, ty + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c5426'; ctx.beginPath();
    ctx.moveTo(tx, ty - 20); ctx.lineTo(tx - 7, ty - 2); ctx.lineTo(tx + 7, ty - 2); ctx.closePath(); ctx.fill();
  }
  if (ch === 'H') { ctx.strokeStyle = '#a8925e'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(px + 10, py + 46); ctx.lineTo(cx, py + 16); ctx.lineTo(px + 54, py + 46); ctx.stroke();
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(cx - 7, py + 24); ctx.lineTo(cx, py + 15); ctx.lineTo(cx + 7, py + 24); ctx.closePath(); ctx.fill(); }
  if (ch === 'R' || ch === 'T') { ctx.fillStyle = ch === 'T' ? '#9a865e' : '#8a7d6e';
    ctx.fillRect(px + 8, py + 40, 48, 14); ctx.fillRect(px + 12, py + 24, 10, 18); ctx.fillRect(px + 42, py + 18, 10, 24);
    ctx.fillStyle = '#00000033'; ctx.fillRect(px + 8, py + 40, 48, 4); }
  if (ch === 'W') { ctx.strokeStyle = '#7fc4de'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const wy = py + 16 + i * 16; ctx.beginPath();
      ctx.moveTo(px + 8, wy); ctx.quadraticCurveTo(cx, wy - 6, px + 56, wy); ctx.stroke(); } }
  if (ch === 'E') for (let i = 0; i < 6; i++) {
    const ex = px + 10 + hash(x, y, i + 9) * 44, ey = py + 12 + hash(y, x, i + 9) * 40;
    ctx.fillStyle = i % 2 ? '#ff7a2a' : '#ffb02a'; ctx.beginPath(); ctx.arc(ex, ey, 3 + hash(x, i, y) * 4, 0, 7); ctx.fill(); }
  if (ch === '#') { ctx.fillStyle = '#5e5e6a'; ctx.beginPath();
    ctx.moveTo(px + 6, py + 58); ctx.lineTo(cx, py + 8); ctx.lineTo(px + 58, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.moveTo(cx - 8, py + 22); ctx.lineTo(cx, py + 8); ctx.lineTo(cx + 8, py + 22); ctx.closePath(); ctx.fill(); }
  if (ch === 'B') { ctx.strokeStyle = '#3a2c14'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(cx, py + 56); ctx.lineTo(cx, py + 8); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(cx, py + 8);
    ctx.lineTo(cx + 26, py + 16); ctx.lineTo(cx, py + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px Georgia'; ctx.fillText('⚑', cx + 4, py + 20); }
  if (ch === '.') for (let i = 0; i < 4; i++) {
    ctx.fillStyle = hash(x, y, i) > 0.7 ? '#e8c8d8' : '#6e8c46';
    ctx.beginPath(); ctx.arc(px + 10 + hash(x, y, i + 3) * 44, py + 10 + hash(y, x, i + 3) * 44, 2, 0, 7); ctx.fill(); }
}
export function drawBoard(ctx, s, ui) {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  ctx.fillStyle = '#0d0a07'; ctx.fillRect(L.bx - 6, L.by - 6, W * 64 + 12, H * 64 + 12);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = s.grid[y][x], px = L.bx + x * 64, py = L.by + y * 64;
    ctx.fillStyle = TILE_FILL[ch][(x + y) % 2]; ctx.fillRect(px, py, 64, 64);
    drawTerrainDecor(ctx, ch, x, y);
    ctx.strokeStyle = '#00000030'; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, 63, 63);
  }
  // move-range overlay: translucent diamonds, never hide the board
  if (ui.moveTiles) for (const t of ui.moveTiles.values()) {
    const [cx, cy] = tileCenter(t.x, t.y);
    ctx.fillStyle = 'rgba(90,200,255,0.30)'; ctx.strokeStyle = 'rgba(140,225,255,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx + 26, cy); ctx.lineTo(cx, cy + 26); ctx.lineTo(cx - 26, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (ui.path) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath();
    ui.path.forEach(([x, y], i) => { const [cx, cy] = tileCenter(x, y); i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy); });
    ctx.stroke(); ctx.setLineDash([]); }
  for (const sm of s.smoke) { const [cx, cy] = tileCenter(sm.x, sm.y);
    ctx.fillStyle = 'rgba(200,200,210,0.55)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx - 14 + i * 10, cy - 6 + (i % 2) * 12, 15, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#333'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SMOKE', cx, cy + 4); ctx.textAlign = 'left'; }
  // attackable targets: red corner brackets + range ring on selected
  const sel = s.units.find(u => u.id === s.selectedId);
  if (sel && sel.side === 'hero' && s.phase === 'player') {
    const [cx, cy] = tileCenter(sel.x, sel.y);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 29, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,90,70,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.arc(cx, cy, Math.min(300, sel.rMax * 64), 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  if (ui.targets) for (const t of ui.targets) {
    const px = L.bx + t.x * 64, py = L.by + t.y * 64;
    ctx.strokeStyle = t.id === s.targetId ? '#ffe27a' : '#ff5040'; ctx.lineWidth = 4;
    for (const [ox, oy, dx, dy] of [[4,4,1,1],[60,4,-1,1],[4,60,1,-1],[60,60,-1,-1]]) {
      ctx.beginPath(); ctx.moveTo(px + ox + dx * 16, py + oy); ctx.lineTo(px + ox, py + oy); ctx.lineTo(px + ox, py + oy + dy * 16); ctx.stroke(); }
  }
  const sorted = s.units.filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, s, u, tileCenter(u.x, u.y));
  for (const f of s.floaters) {
    ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.textAlign = 'left';
  }
  ctx.restore();
}
export { TERRAIN, key };
