// panels-hud.js — right panel (unit card, damage preview, abilities), log, overlays
import { L } from './render-board.js';
import { TERRAIN } from './data-classes.js';
import { OBJECTIVE_TEXT, MAPS } from './maps-campaign.js';
import { selected, attackPreview, heroesAlive, foesAlive, medalFor } from './state-rules.js';
import { tileAt } from './pathfinding-los.js';

export const BUTTONS = [
  { id: 'attack', label: '⚔ Attack (click foe)', x: L.px + 16, y: 470, w: 200, h: 40 },
  { id: 'special', label: '✦ Special', x: L.px + 228, y: 470, w: 204, h: 40 },
  { id: 'overwatch', label: '👁 Overwatch', x: L.px + 16, y: 518, w: 200, h: 40 },
  { id: 'wait', label: '⏳ Wait / Done', x: L.px + 228, y: 518, w: 204, h: 40 },
  { id: 'endturn', label: '▶ END TURN (Space)', x: L.px + 16, y: 566, w: 416, h: 46 },
  { id: 'restart', label: '↺ Restart map', x: L.px + 16, y: 620, w: 200, h: 36 },
  { id: 'campaign', label: '🗺 Campaign', x: L.px + 228, y: 620, w: 204, h: 36 },
];
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(32,24,16,0.94)'; ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const wd of words) {
    if (ctx.measureText(line + wd).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += wd + ' ';
  }
  ctx.fillText(line, x, yy); return yy + lh;
}
export function drawPanels(ctx, s, ui) {
  panel(ctx, L.px, 104, L.pw, 576);
  const sel = selected(s);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('OBJECTIVE', L.px + 16, 130);
  ctx.fillStyle = '#f3e2c0'; ctx.font = '15px sans-serif';
  let y = wrap(ctx, OBJECTIVE_TEXT[s.map.objective] +
    (s.map.objective === 'survive' ? ` — turn ${Math.min(s.turn, s.map.surviveTurns)}/${s.map.surviveTurns}` : '') +
    (s.map.objective === 'seize' && s.bannerHeld ? ' — HOLDING!' : ''), L.px + 16, 152, 416, 19);
  ctx.fillStyle = '#cbb27f'; ctx.font = '13.5px sans-serif';
  y = wrap(ctx, s.map.brief, L.px + 16, y + 2, 416, 17);
  ctx.fillStyle = '#9fd49f'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Heroes ${heroesAlive(s).length}/6    Enemies left ${foesAlive(s).length}    Kills ${s.kills}`, L.px + 16, y + 8);
  y += 30;
  if (sel) {
    ctx.fillStyle = sel.color; ctx.beginPath(); ctx.arc(L.px + 34, y + 16, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(`${sel.name} — ${sel.cls}`, L.px + 60, y + 14);
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#e8dcc0';
    ctx.fillText(`HP ${sel.hp}/${sel.maxHp} · Move ${sel.move} · Range ${sel.rMin}-${sel.rMax} · Dmg ${sel.dmg[0]}-${sel.dmg[1]} · Armor ${sel.armor} · AP ${sel.ap}/2`, L.px + 16, y + 42);
    ctx.fillStyle = '#cbb27f'; ctx.font = '13.5px sans-serif';
    y = wrap(ctx, sel.blurb + '  Terrain: ' + TERRAIN[tileAt(s, sel.x, sel.y)].name +
      ' (' + TERRAIN[tileAt(s, sel.x, sel.y)].desc + ')', L.px + 16, y + 62, 416, 17);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('✦ ' + sel.special + ': ', L.px + 16, y + 4);
    ctx.fillStyle = '#e8dcc0'; ctx.font = '13.5px sans-serif';
    ctx.fillText(sel.specialDesc.length > 64 ? sel.specialDesc.slice(0, 63) + '…' : sel.specialDesc, L.px + 16, y + 22);
  }
  // damage preview card — criterion 3 made visible
  const target = s.units.find(u => u.id === s.targetId && u.hp > 0);
  if (sel && target && target.side === 'enemy') {
    const pv = attackPreview(s, sel, target, { aimed: s.mode === 'special' && sel.cls === 'Arbalist' });
    panel(ctx, L.px + 12, 330, 424, 128);
    ctx.fillStyle = '#ff9a8a'; ctx.font = 'bold 15.5px Georgia, serif';
    ctx.fillText(`⚔ ${sel.name} → ${target.cls}  ${pv.hit}% HIT · ${pv.dmgLo}-${pv.dmgHi} dmg · ${pv.crit}% crit`, L.px + 24, 356);
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#f3e2c0';
    const lines = pv.parts.map(p => `${p[0]} ${p[1] >= 0 ? '+' : ''}${p[1]}`).join('   ·   ');
    wrap(ctx, lines, L.px + 24, 380, 400, 19);
    ctx.fillStyle = pv.hit >= 70 ? '#9fd49f' : pv.hit >= 45 ? '#ffd76a' : '#ff9a8a';
    ctx.font = 'bold 14.5px sans-serif';
    ctx.fillText(pv.flank ? 'FLANKED — cover negated! Click the foe to strike.'
      : !pv.los ? 'No line of sight — smoke/cliff blocks. Move for a lane!'
      : !pv.inRange ? `Out of range (${pv.dist} tiles, need ${sel.rMin}-${sel.rMax}).`
      : 'Click the foe to attack. Blue diamonds = move range.', L.px + 24, 442);
  } else {
    ctx.fillStyle = '#cbb27f'; ctx.font = '14px sans-serif';
    wrap(ctx, 'Click a hero → blue diamonds show move range, red brackets show foes in range. Hover a foe for the full hit breakdown. Keys: Tab next hero · 1 attack · 2 special · 3 overwatch · Space end turn.',
      L.px + 16, 356, 416, 19);
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 13.5px sans-serif';
    ctx.fillText('TERRAIN: 🌲 forest cover-20 · ⛰ hill +10 hit · 🏛 ruins -35 · 🌊 river exposed', L.px + 16, 420);
    ctx.fillText('🔥 ember burns 4 (push foes in!) · 🏰 fort heals · ⚑ banner seize', L.px + 16, 442);
  }
  for (const b of BUTTONS) {
    const active = (b.id === s.mode) || (b.id === 'special' && s.mode === 'special');
    ctx.fillStyle = b.id === 'endturn' ? '#7a4a16' : active ? '#4a6b8a' : '#3a2e1e';
    ctx.strokeStyle = active ? '#ffd76a' : '#8a6d3b'; ctx.lineWidth = active ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    const label = b.id === 'special' && sel ? '✦ ' + sel.special : b.label;
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 5); ctx.textAlign = 'left';
  }
  // combat log strip
  panel(ctx, 24, 688, 768, 96);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('COMBAT LOG', 40, 708);
  ctx.font = '14.5px sans-serif';
  s.log.slice(-4).forEach((line, i) => {
    ctx.fillStyle = line.includes('MISS') ? '#ff9a8a' : line.includes('CRIT') || line.includes('DOWN') ? '#ffd76a' : '#e8dcc0';
    ctx.fillText(line, 40, 730 + i * 15);
  });
  panel(ctx, L.px, 688, L.pw, 96);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('COMBOS THAT WIN MAPS', L.px + 16, 708);
  ctx.fillStyle = '#e8dcc0'; ctx.font = '13.5px sans-serif';
  ['◎ Shade MARK → Arbalist aimed crit', '🛡 Vanguard PUSH → ember bed burn',
   '👁 Overwatch lanes vs wolves', '🌲 Flank = cover negated +15 hit'].forEach((t, i) =>
    ctx.fillText(t, L.px + 16, 730 + i * 15));
}
export function drawCampaign(ctx, s, ui) {
  ctx.fillStyle = 'rgba(10,7,5,0.88)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 52px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('IRONBLOOM TACTICS', 640, 110);
  ctx.fillStyle = '#f3e2c0'; ctx.font = '19px Georgia, serif';
  ctx.fillText('Eight maps. Six heroes. Every shot previewed, every miss explained.', 640, 146);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#cbb27f';
  ctx.fillText('Flank to negate cover · Mark prey for crits · Push brutes into embers · Overwatch the lanes', 640, 174);
  MAPS.forEach((m, i) => {
    const x = 190 + (i % 4) * 230, y = 210 + Math.floor(i / 4) * 170;
    const done = ui.medals[i];
    ctx.fillStyle = i === ui.mapIndex ? '#4a3a1e' : '#2c2114';
    ctx.strokeStyle = done ? '#ffd76a' : '#8a6d3b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, 210, 140, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif';
    wrap(ctx, m.name, x + 14, y + 30, 182, 20);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#cbb27f';
    ctx.fillText(OBJECTIVE_TEXT[m.objective].split(' — ')[0] + ' · par ' + m.par + ' turns', x + 14, y + 86);
    ctx.fillText(m.foes.length + ' enemies', x + 14, y + 106);
    ctx.fillStyle = done === 'GOLD' ? '#ffd76a' : '#9fd49f'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText(done ? '★ ' + done : '▶ click to play', x + 14, y + 128);
  });
  ctx.fillStyle = '#e8dcc0'; ctx.font = '16px sans-serif';
  ctx.fillText(`Difficulty: ${['Story', 'Normal', 'Iron'][ui.difficulty]}  (click to change)      ·      Heroes heal +6 between maps; the fallen return at half strength.`, 640, 610);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('▶  START MAP ' + (ui.mapIndex + 1), 640, 665);
  ctx.textAlign = 'left';
}
export function drawDebrief(ctx, s, ui) {
  ctx.fillStyle = 'rgba(10,7,5,0.78)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 150, 600, 470);
  const win = s.result === 'victory';
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#ffd76a' : '#ff7a6a'; ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(win ? 'VICTORY' : 'DEFEAT', 640, 235);
  ctx.fillStyle = '#f3e2c0'; ctx.font = '20px Georgia, serif';
  ctx.fillText(s.map.name + ' — ' + OBJECTIVE_TEXT[s.map.objective], 640, 272);
  ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(win ? '★ ' + medalFor(s) + ' MEDAL ★' : 'The squad falls. The map remains.', 640, 325);
  ctx.font = '17px sans-serif'; ctx.fillStyle = '#e8dcc0';
  const acc = s.shotsFired ? Math.round(100 * s.shotsHit / s.shotsFired) : 0;
  [`Turns ${s.turn} (par ${s.map.par})   ·   Kills ${s.kills}   ·   Heroes standing ${heroesAlive(s).length}/6`,
   `Shots ${s.shotsHit}/${s.shotsFired} hit (${acc}%) — every miss named its reason`,
   `Campaign: ${ui.medals.filter(Boolean).length}/8 maps cleared · ${ui.medals.filter(m => m === 'GOLD').length} gold`,
   '', win && s.mapIndex < 7 ? '▶ Next map (Enter)      🗺 Campaign (C)' : '↺ Retry (Enter)      🗺 Campaign (C)']
    .forEach((t, i) => ctx.fillText(t, 640, 375 + i * 34));
  // campaign strip
  MAPS.forEach((m, i) => {
    const x = 400 + i * 62;
    ctx.fillStyle = ui.medals[i] ? '#7a5c16' : '#3a2e1e';
    ctx.strokeStyle = '#8a6d3b'; ctx.beginPath(); ctx.roundRect(x, 530, 52, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.fillText(String(i + 1), x + 26, 552);
    ctx.font = '11px sans-serif'; ctx.fillText(ui.medals[i] || '·', x + 26, 568);
  });
  ctx.textAlign = 'left';
}
