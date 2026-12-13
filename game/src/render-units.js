// render-units.js — distinct class silhouettes, HP/AP pips, status badges
export function drawUnit(ctx, s, u, [cx, cy]) {
  const hero = u.side === 'hero';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 20, 7, 0, 0, 7); ctx.fill();
  // body: cloak trapezoid in class color
  ctx.fillStyle = u.dark;
  ctx.beginPath(); ctx.moveTo(cx - 15, cy + 24); ctx.lineTo(cx - 9, cy - 6);
  ctx.lineTo(cx + 9, cy - 6); ctx.lineTo(cx + 15, cy + 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = u.color;
  ctx.beginPath(); ctx.moveTo(cx - 11, cy + 22); ctx.lineTo(cx - 7, cy - 4);
  ctx.lineTo(cx + 7, cy - 4); ctx.lineTo(cx + 11, cy + 22); ctx.closePath(); ctx.fill();
  // head + helm/hood by class
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(cx, cy - 13, 8, 0, 7); ctx.fill();
  ctx.fillStyle = u.dark;
  if (u.cls === 'Vanguard' || u.cls === 'Brute' || u.cls === 'Captain Vex') {
    ctx.fillRect(cx - 9, cy - 22, 18, 8); ctx.fillRect(cx - 2, cy - 27, 4, 6);
  } else if (u.cls === 'Shade' || u.cls === 'Hexer') {
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 6); ctx.lineTo(cx, cy - 26); ctx.lineTo(cx + 10, cy - 6); ctx.closePath(); ctx.fill();
  } else if (u.cls === 'Ash Wolf') {
    ctx.fillStyle = u.color; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 20, 11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 18, cy - 2, 9, 0, 7); ctx.fill();
    ctx.fillStyle = u.dark; ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 9); ctx.lineTo(cx + 15, cy - 18); ctx.lineTo(cx + 19, cy - 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5040'; ctx.beginPath(); ctx.arc(cx + 21, cy - 4, 2, 0, 7); ctx.fill();
  } else { ctx.beginPath(); ctx.arc(cx, cy - 15, 9, Math.PI, 0); ctx.fill(); }
  // weapon silhouettes — the class reads at a glance
  ctx.strokeStyle = '#e8e8f0'; ctx.fillStyle = '#c8ccd4'; ctx.lineWidth = 3;
  const w = u.cls;
  if (w === 'Vanguard') { ctx.fillStyle = '#b8860b'; ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 12); ctx.lineTo(cx + 26, cy - 8); ctx.lineTo(cx + 24, cy + 14);
    ctx.lineTo(cx + 17, cy + 20); ctx.lineTo(cx + 11, cy + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.stroke(); }
  else if (w === 'Lancer' || w === 'Raider' || w === 'Sapper') { ctx.beginPath();
    ctx.moveTo(cx + 10, cy + 18); ctx.lineTo(cx + 26, cy - 26); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx + 26, cy - 32);
    ctx.lineTo(cx + 21, cy - 20); ctx.lineTo(cx + 30, cy - 21); ctx.closePath(); ctx.fill(); }
  else if (w === 'Arbalist' || w === 'Bowman') { ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx + 16, cy, 16, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(cx + 16 + 16 * Math.cos(-1.2), cy + 16 * Math.sin(-1.2));
    ctx.lineTo(cx + 16 + 16 * Math.cos(1.2), cy + 16 * Math.sin(1.2)); ctx.stroke(); }
  else if (w === 'Pyre' || w === 'Hexer') { ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.arc(cx + 17, cy - 8, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(cx + 17, cy - 10, 4, 0, 7); ctx.fill(); }
  else if (w === 'Mender') { ctx.strokeStyle = '#7a5a2c'; ctx.beginPath();
    ctx.moveTo(cx + 14, cy + 20); ctx.lineTo(cx + 14, cy - 24); ctx.stroke();
    ctx.fillStyle = '#7fe07f'; ctx.fillRect(cx + 10, cy - 30, 8, 3); ctx.fillRect(cx + 12.5, cy - 32.5, 3, 8); }
  else if (w === 'Shade') { ctx.beginPath(); ctx.moveTo(cx - 14, cy + 6); ctx.lineTo(cx - 26, cy - 8);
    ctx.moveTo(cx + 14, cy + 6); ctx.lineTo(cx + 26, cy - 8); ctx.stroke(); }
  else if (w === 'Brute' || w === 'Captain Vex') { ctx.strokeStyle = '#5a3a1d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 16); ctx.lineTo(cx + 24, cy - 18); ctx.stroke();
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(cx + 16, cy - 28, 16, 12); }
  // side ring + name
  ctx.strokeStyle = hero ? '#7fe07f' : '#ff5040'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 19, 6.5, 0, 0, 7); ctx.stroke();
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
  const label = hero ? u.name + ' · ' + u.cls : u.cls;
  ctx.strokeText(label, cx, cy - 34); ctx.fillStyle = '#fff'; ctx.fillText(label, cx, cy - 34);
  // HP bar + AP pips
  ctx.fillStyle = '#000000aa'; ctx.fillRect(cx - 22, cy + 27, 44, 7);
  ctx.fillStyle = u.hp / u.maxHp > 0.4 ? '#5ec95e' : '#e04b3a';
  ctx.fillRect(cx - 21, cy + 28, 42 * Math.max(0, u.hp / u.maxHp), 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText(u.hp + '/' + u.maxHp, cx, cy + 44);
  if (hero) for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < u.ap ? '#ffd76a' : '#555';
    ctx.beginPath(); ctx.arc(cx - 6 + i * 12, cy + 50, 4, 0, 7); ctx.fill();
  }
  // status badges
  ctx.font = 'bold 12px sans-serif';
  if (u.marked > 0) { ctx.fillStyle = '#ff5040'; ctx.fillText('◎ MARKED', cx, cy - 46); }
  if (u.overwatch) { ctx.fillStyle = '#7fc4de'; ctx.fillText('👁 OVERWATCH', cx, cy - 46); }
  if (u.burn > 0) { ctx.fillStyle = '#ff8a2a'; ctx.fillText('🔥', cx + 24, cy - 20); }
  ctx.textAlign = 'left';
}
