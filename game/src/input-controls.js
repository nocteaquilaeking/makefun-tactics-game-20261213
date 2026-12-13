// input-controls.js — mouse/touch/keyboard mapping to board tiles and buttons
import { L, } from './render-board.js';
import { BUTTONS } from './panels-hud.js';
export function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const cx = (ev.clientX - r.left) * 1280 / r.width;
  const cy = (ev.clientY - r.top) * 800 / r.height;
  return [cx, cy];
}
export function tileFromPos([x, y]) {
  const tx = Math.floor((x - L.bx) / L.tile), ty = Math.floor((y - L.by) / L.tile);
  return (tx >= 0 && tx < 12 && ty >= 0 && ty < 9) ? { x: tx, y: ty } : null;
}
export function buttonFromPos([x, y]) {
  return BUTTONS.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}
export function bindInput(canvas, handlers) {
  canvas.addEventListener('pointermove', ev => handlers.hover(canvasPos(canvas, ev)));
  canvas.addEventListener('pointerdown', ev => { ev.preventDefault(); handlers.click(canvasPos(canvas, ev)); });
  window.addEventListener('keydown', ev => handlers.key(ev));
}
