// shots-scenes.js — deterministic screenshot scenes (?shot=cover|play|combo|end)
// Real game states, arranged mid-battle so each frame shows the full checklist.
export function applyShotScene(shot, api) {
  const { startMap, ui, getState, log } = api;
  const place = (s, id, x, y, hp) => { const u = s.units.find(u => u.id === id);
    if (u) { u.x = x; u.y = y; if (hp) u.hp = hp; } return u; };
  if (shot === 'cover') {
    startMap(4); const s = getState(); s.turn = 4;
    place(s, 'h0', 4, 4); place(s, 'h1', 3, 5); place(s, 'h2', 6, 6);
    place(s, 'h3', 2, 6); place(s, 'h4', 5, 7); place(s, 'h5', 8, 4);
    const vex = s.units.find(u => u.cls === 'Captain Vex');
    vex.x = 6; vex.y = 3; vex.hp = 19; vex.marked = 2;
    place(s, 'e1', 5, 3, 22); place(s, 'e2', 7, 3, 9);
    s.units.find(u => u.id === 'h0').overwatch = true;
    s.selectedId = 'h2'; s.targetId = vex.id; s.mode = 'special';
    log('Ilya MARKS Captain Vex — allies +15 hit, +25% crit.');
    log('👁 Bram on OVERWATCH covering the ember gate.');
    log('Wren lines up the aimed bolt: flank + mark + high ground…');
    return s;
  }
  if (shot === 'play') {
    startMap(0); const s = getState(); s.turn = 2;
    place(s, 'h0', 4, 6); place(s, 'h1', 5, 5); place(s, 'h2', 2, 6);
    place(s, 'h3', 3, 7); place(s, 'h4', 4, 8); place(s, 'h5', 6, 6);
    s.selectedId = 'h1'; s.mode = 'move';
    log('Sera: blue diamonds = move range (forest costs 2, river 3).');
    log('Red brackets = foes inside spear reach 1-2.');
    return s;
  }
  if (shot === 'combo') {
    startMap(2); const s = getState(); s.turn = 5;
    place(s, 'h0', 6, 4); place(s, 'h1', 4, 4); place(s, 'h2', 3, 6);
    place(s, 'h3', 7, 6); place(s, 'h4', 5, 7); place(s, 'h5', 7, 4);
    const brute = s.units.find(u => u.cls === 'Brute');
    brute.x = 6; brute.y = 3; brute.hp = 17; brute.marked = 1; brute.burn = 1;
    s.smoke.push({ x: 8, y: 4, turns: 2 });
    s.units.find(u => u.id === 'h1').overwatch = true;
    s.selectedId = 'h0'; s.targetId = brute.id; s.mode = 'special';
    log('🛡 Bram SHIELD PUSHED the Raider into the ember bed 🔥 BURN -4');
    log('Odile SMOKE blocks the bowmen sight line.');
    log('Sera pierces through — MARKED Brute takes crit damage!');
    return s;
  }
  if (shot === 'end') {
    ui.medals = ['GOLD', 'SILVER', 'GOLD', null, 'GOLD', null, null, null];
    startMap(4); const s = getState();
    s.turn = 7; s.kills = 7; s.shotsFired = 21; s.shotsHit = 16; s.result = 'victory';
    place(s, 'h0', 5, 3); place(s, 'h1', 6, 4); place(s, 'h2', 4, 5);
    place(s, 'h3', 7, 5); place(s, 'h4', 5, 6); place(s, 'h5', 6, 3);
    s.units.filter(u => u.side === 'enemy').forEach(u => u.hp = 0);
    ui.screen = 'debrief';
    return s;
  }
  return null;
}
