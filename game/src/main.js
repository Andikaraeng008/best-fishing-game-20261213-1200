// Deep Lantern Abyss wiring: input (keyboard + mouse), the frame loop, and
// draining rule events into synthesized sound. All rules live in rules.js.
import { newGame, update, strike, cast, buy, nextDay } from './rules.js';
import { render, buttonsFor } from './render.js';
import { applyShot } from './shots.js';
import { wakeAudio, toggleMute, sfx } from './audio.js';
import { yToDepth } from './config.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const game = newGame(seed);
const shot = params.get('shot');
const posed = applyShot(game, shot);

const input = { hold: false, left: false, right: false, up: false, down: false, mouseX: null, mouseDepth: null };
let hoverId = null;
let reelClickAt = 0;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height,
  };
}
function buttonAt(x, y) {
  const list = buttonsFor(game);
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}
function pressButton(id) {
  wakeAudio();
  if (id === 'shop') game.panel = game.panel === 'shop' ? null : 'shop';
  else if (id === 'log') game.panel = game.panel === 'log' ? null : 'log';
  else if (id === 'close') game.panel = null;
  else if (id === 'cast') cast(game);
  else if (id === 'start' || id === 'continue') strike(game);
  else if (id === 'nextday') nextDay(game);
  else if (id && id.startsWith('buy')) buy(game, Number(id.slice(3)));
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  hoverId = buttonAt(p.x, p.y);
  if (!hoverId) {
    input.mouseX = p.x;
    if (game.state === 'aim' && !game.panel && p.y > 130 && p.y < 600) input.mouseDepth = yToDepth(p.y);
  }
  canvas.style.cursor = hoverId ? 'pointer' : 'crosshair';
});
canvas.addEventListener('pointerdown', (event) => {
  wakeAudio();
  const p = canvasPoint(event);
  const id = buttonAt(p.x, p.y);
  if (id) { pressButton(id); return; }
  if (game.panel) return;
  input.hold = true;
  if (game.state !== 'reel') strike(game);
});
window.addEventListener('pointerup', () => { input.hold = false; });
canvas.addEventListener('pointerleave', () => { input.mouseX = null; input.mouseDepth = null; hoverId = null; });

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
};
window.addEventListener('keydown', (event) => {
  wakeAudio();
  if (KEYMAP[event.code]) {
    input[KEYMAP[event.code]] = true;
    input.mouseX = null; input.mouseDepth = null; // keyboard aim wins until the mouse moves again
    event.preventDefault(); return;
  }
  if (event.repeat) return;
  if (event.code === 'Space' || event.code === 'Enter') {
    event.preventDefault();
    input.hold = true;
    if (!game.panel && game.state !== 'reel') strike(game);
  } else if (event.code === 'KeyB') pressButton('shop');
  else if (event.code === 'KeyL' || event.code === 'Tab') { event.preventDefault(); pressButton('log'); }
  else if (event.code === 'Escape') game.panel = null;
  else if (event.code === 'KeyM') { game.message = toggleMute() ? 'Sound off.' : 'Sound on.'; game.messageIn = 1.6; }
  else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(event.code) && game.panel === 'shop') {
    buy(game, Number(event.code.slice(5)) - 1);
  }
});
window.addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
  if (event.code === 'Space' || event.code === 'Enter') input.hold = false;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!posed) update(game, dt, input);
  for (const name of game.events.splice(0)) if (sfx[name]) sfx[name]();
  if (game.state === 'reel' && input.hold && now - reelClickAt > 130) {
    reelClickAt = now;
    sfx.reel();
  }
  render(ctx, game, hoverId);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the local play-test harness (state only, no cheats in play).
window.__abyss = { game, strike, cast, buy };
