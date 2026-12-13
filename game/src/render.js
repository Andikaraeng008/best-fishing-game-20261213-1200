// Deep Lantern Abyss renderer: one canvas, a painted cross-section of the
// sea from the lantern boat at the surface to the starless floor at 400 m.
import { VIEW, ZONES, MAX_DEPTH, depthToY, zoneAt, UPGRADES, upgradePrice, TENSION } from './config.js';
import { safeHi, snapAt, lightDepth } from './rules.js';
import { hash01 } from './random.js';

const W = VIEW.w, H = VIEW.h;
const FONT = 'Georgia, "Times New Roman", serif';

// Clickable regions, shared by the painter and the input handler.
export function buttonsFor(g) {
  const b = [
    { id: 'shop', x: 1012, y: 14, w: 118, h: 40, label: '⚖ SHOP' },
    { id: 'log', x: 1142, y: 14, w: 118, h: 40, label: '☰ LOG' },
  ];
  if (g.state === 'aim' && !g.panel) b.push({ id: 'cast', x: 36, y: 612, w: 230, h: 72, label: '🎣 CAST' });
  if (g.state === 'title') b.push({ id: 'start', x: 490, y: 470, w: 300, h: 68, label: 'LIGHT THE LANTERN' });
  if (g.state === 'caught' && !g.panel) b.push({ id: 'continue', x: 490, y: 540, w: 300, h: 60, label: 'CAST AGAIN' });
  if (g.state === 'dayend' && !g.panel) b.push({ id: 'nextday', x: 490, y: 548, w: 300, h: 60, label: 'NEXT DAY →' });
  if (g.panel) {
    b.push({ id: 'close', x: 1036, y: 96, w: 44, h: 40, label: '✕' });
    if (g.panel === 'shop') UPGRADES.forEach((u, i) => b.push({ id: 'buy' + i, x: 872, y: 196 + i * 104, w: 196, h: 52, label: 'BUY' }));
  }
  return b;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(4,18,36,0.88)') {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(127,208,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eaf6ff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawFish(ctx, species, x, y, dir, scale, t, alpha = 1) {
  const s = species.size * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = species.glow;
  ctx.shadowBlur = 26 * scale;
  const wag = Math.sin(t * 6 + x * 0.02) * 0.16;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, 0);
  ctx.lineTo(-s * 0.78, -s * 0.34 + wag * s * 0.4);
  ctx.lineTo(-s * 0.7, wag * s * 0.4);
  ctx.lineTo(-s * 0.78, s * 0.34 + wag * s * 0.4);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -s * 0.34, 0, s * 0.34);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.52, s * 0.31, 0, 0, Math.PI * 2);
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, -s * 0.26);
  ctx.quadraticCurveTo(s * 0.02, -s * 0.55, s * 0.24, -s * 0.24);
  ctx.closePath(); ctx.fill();
  // glowing spots along the flank
  ctx.shadowBlur = 14 * scale;
  ctx.fillStyle = species.glow;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-s * 0.3 + i * s * 0.19, Math.sin(i * 1.7) * s * 0.1, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // eye
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#04101f';
  ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.07, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s * 0.36, -s * 0.09, s * 0.02, 0, Math.PI * 2); ctx.fill();
  // species signatures
  if (species.id === 'angler') {
    ctx.strokeStyle = species.fin; ctx.lineWidth = 3 * scale;
    ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.3); ctx.quadraticCurveTo(s * 0.55, -s * 0.62, s * 0.72, -s * 0.4); ctx.stroke();
    ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 22 * scale; ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(s * 0.72, -s * 0.38, s * 0.09, 0, Math.PI * 2); ctx.fill();
  }
  if (species.id === 'crown') {
    ctx.fillStyle = '#ffd76a'; ctx.shadowColor = '#ffc21f'; ctx.shadowBlur = 16 * scale;
    ctx.beginPath();
    const cx = s * 0.18, cy = -s * 0.34;
    ctx.moveTo(cx - s * 0.16, cy); ctx.lineTo(cx - s * 0.16, cy - s * 0.2); ctx.lineTo(cx - s * 0.05, cy - s * 0.08);
    ctx.lineTo(cx, cy - s * 0.26); ctx.lineTo(cx + s * 0.06, cy - s * 0.08); ctx.lineTo(cx + s * 0.16, cy - s * 0.2);
    ctx.lineTo(cx + s * 0.16, cy); ctx.closePath(); ctx.fill();
  }
  if (species.id === 'puffer') {
    ctx.strokeStyle = species.glow; ctx.lineWidth = 2 * scale;
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.24);
      ctx.lineTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.36);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSkyAndBoat(ctx, g, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  sky.addColorStop(0, '#0a1836'); sky.addColorStop(0.7, '#173a63'); sky.addColorStop(1, '#2a5a86');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, VIEW.surfaceY);
  for (let i = 0; i < 90; i++) {
    const x = hash01(i * 3 + 1) * W, y = hash01(i * 7 + 2) * 92;
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillStyle = '#dff2ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.shadowColor = '#cfe9ff'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#eef7ff';
  ctx.beginPath(); ctx.arc(1130, 46, 25, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0d2148';
  ctx.beginPath(); ctx.arc(1144, 38, 21, 0, Math.PI * 2); ctx.fill();
  return { rodTip: { x: 640, y: 64 + Math.sin(t * 1.4) * 2.5 }, lantern: { x: 298, y: 30 } };
}

function drawBoat(ctx, g, t) {
  // boat, fisher, lantern, rod — drawn after the HUD so the lantern boat
  // is never hidden behind the top bar; the rod tip starts every line.
  const bob = Math.sin(t * 1.4) * 2.5;
  const bx = 200, by = VIEW.surfaceY - 6 + bob;
  ctx.fillStyle = '#3a2415';
  ctx.beginPath();
  ctx.moveTo(bx - 108, by - 16); ctx.lineTo(bx + 116, by - 16); ctx.lineTo(bx + 82, by + 16);
  ctx.lineTo(bx - 70, by + 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(bx - 108, by - 24, 224, 10);
  // fisher silhouette
  ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx + 6, by - 22); ctx.lineTo(bx + 2, by - 56); ctx.stroke(); // torso
  ctx.beginPath(); ctx.moveTo(bx + 2, by - 50); ctx.lineTo(bx + 34, by - 38); ctx.stroke(); // arm
  ctx.fillStyle = '#0b1220';
  ctx.beginPath(); ctx.arc(bx + 2, by - 66, 11, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillRect(bx - 16, by - 76, 38, 6); // hat brim
  // rod arcing to the right, tip above the aim column
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(bx + 30, by - 40); ctx.quadraticCurveTo(bx + 220, by - 74, 640, 64 + bob); ctx.stroke();
  // lantern on a bow post, clear of the title and the fisher
  ctx.strokeStyle = '#241505'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(bx + 98, by - 20); ctx.lineTo(bx + 98, by - 74); ctx.stroke();
  const flick = 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23) * 0.04;
  ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = 46 * flick;
  ctx.fillStyle = '#ffd76a';
  rr(ctx, bx + 86, by - 96, 24, 28, 6); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#241505'; ctx.lineWidth = 3; rr(ctx, bx + 86, by - 96, 24, 28, 6); ctx.stroke();
}

function drawSea(ctx, g, t, lantern) {
  for (const z of ZONES) {
    const y0 = depthToY(z.from), y1 = depthToY(z.to);
    const grad = ctx.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, z.top); grad.addColorStop(1, z.bottom);
    ctx.fillStyle = grad; ctx.fillRect(0, y0, W, y1 - y0 + 1);
  }
  // surface shimmer
  ctx.strokeStyle = 'rgba(190,235,255,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = VIEW.surfaceY + Math.sin(x * 0.03 + t * 2.2) * 2.4;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // lantern light cone reaching lightDepth metres
  const reach = depthToY(Math.min(MAX_DEPTH, lightDepth(g)));
  const cone = ctx.createLinearGradient(0, VIEW.surfaceY, 0, reach);
  cone.addColorStop(0, 'rgba(255,183,46,0.30)');
  cone.addColorStop(1, 'rgba(255,183,46,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(lantern.x - 14, VIEW.surfaceY);
  ctx.lineTo(lantern.x + 14, VIEW.surfaceY);
  ctx.lineTo(760, reach);
  ctx.lineTo(120, reach);
  ctx.closePath(); ctx.fill();
  // god rays
  ctx.fillStyle = 'rgba(160,220,255,0.05)';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 230 + Math.sin(t * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY); ctx.lineTo(x + 46, VIEW.surfaceY);
    ctx.lineTo(x + 130, depthToY(210)); ctx.lineTo(x + 30, depthToY(210));
    ctx.closePath(); ctx.fill();
  }
  // plankton motes
  for (let i = 0; i < 130; i++) {
    const x = (hash01(i * 11 + 5) * W + t * (4 + hash01(i) * 8)) % W;
    const y = VIEW.surfaceY + hash01(i * 13 + 6) * (VIEW.floorY - VIEW.surfaceY);
    ctx.globalAlpha = 0.14 + 0.3 * hash01(i * 17);
    ctx.fillStyle = i % 5 === 0 ? '#8ff2d8' : '#bfe9ff';
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // abyss floor + bioluminescent coral gardens
  ctx.fillStyle = '#030a1e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, VIEW.floorY + 8 + hash01(x) * 14);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  const coralHues = ['#ff5cb8', '#1fe0a8', '#8a5cff', '#ffb52e', '#4da3ff'];
  for (let i = 0; i < 26; i++) {
    const x = 30 + hash01(i * 19 + 3) * (W - 60);
    const baseY = VIEW.floorY + 16 + hash01(i * 23) * 10;
    const hgt = 22 + hash01(i * 29) * 52;
    const hue = coralHues[i % coralHues.length];
    ctx.strokeStyle = hue; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.shadowColor = hue; ctx.shadowBlur = 12;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + b * 12, baseY - hgt * 0.6, x + b * 20, baseY - hgt);
      ctx.stroke();
      ctx.fillStyle = hue;
      ctx.beginPath(); ctx.arc(x + b * 20, baseY - hgt, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  // rock shelves on both walls with glow anemones
  for (const side of [0, 1]) {
    for (let i = 0; i < 7; i++) {
      const y = depthToY(70 + i * 48);
      const wdt = 44 + hash01(i * 31 + side * 7) * 66;
      ctx.fillStyle = '#06122b';
      ctx.beginPath();
      if (side === 0) { ctx.moveTo(0, y); ctx.lineTo(wdt, y + 14); ctx.lineTo(0, y + 40); }
      else { ctx.moveTo(W, y); ctx.lineTo(W - wdt, y + 14); ctx.lineTo(W, y + 40); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = coralHues[(i + side * 2) % coralHues.length];
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(side === 0 ? wdt * 0.55 : W - wdt * 0.55, y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
}

function drawJellies(ctx, g, t) {
  for (const j of g.jellies) {
    const x = j.x + Math.sin(t * 0.5 + j.phase) * 14;
    const y = depthToY(j.depth) + Math.sin(t * 0.9 + j.phase) * 7;
    ctx.save();
    ctx.shadowColor = j.hue; ctx.shadowBlur = 20;
    ctx.fillStyle = j.hue; ctx.globalAlpha = 0.82;
    ctx.beginPath(); ctx.arc(x, y, j.r, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = j.hue; ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * j.r * 0.36, y);
      ctx.quadraticCurveTo(x + i * j.r * 0.36 + Math.sin(t * 3 + i) * 5, y + j.r * 0.9, x + i * j.r * 0.3, y + j.r * 1.7);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawLineAndLure(ctx, g, t, rodTip) {
  const inWater = ['sink', 'wait', 'bite', 'reel'].includes(g.state);
  const lureX = g.state === 'aim' ? g.aimX : g.lure.x;
  const lureY = g.state === 'aim' ? VIEW.surfaceY + 4 : depthToY(g.lure.depth);
  if (g.state === 'aim') {
    // dashed guide to the chosen depth with a glowing target ring
    const ty = depthToY(g.targetDepth);
    ctx.strokeStyle = 'rgba(255,215,106,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(lureX, VIEW.surfaceY); ctx.lineTo(lureX, ty); ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lureX, ty, 17 + Math.sin(t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    text(ctx, `${Math.round(g.targetDepth)} m`, lureX + 30, ty, 24, '#ffd76a');
    text(ctx, zoneAt(g.targetDepth).name, lureX + 30, ty + 28, 19, '#bfe9ff', 'left', 'normal');
  }
  if (!inWater && g.state !== 'aim') return;
  // the line itself, bowing with tension while reeling
  const bow = g.state === 'reel' ? (g.tension / 100) * 46 : 12;
  ctx.strokeStyle = g.state === 'reel' && g.tension > safeHi(g) ? '#ff7a6b' : 'rgba(240,250,255,0.92)';
  ctx.lineWidth = g.state === 'reel' ? 3 : 2.2;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo((rodTip.x + lureX) / 2 + bow, (rodTip.y + lureY) / 2, lureX, lureY);
  ctx.stroke();
  // glowing lure
  const lureGlow = 15 + g.levels.lure * 7;
  ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = lureGlow + Math.sin(t * 6) * 5;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lureX, lureY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(lureX + 3, lureY + 9, 7, Math.PI * 0.15, Math.PI * 1.25); ctx.stroke();
  if (g.state === 'bite') {
    const pop = 1 + Math.sin(t * 18) * 0.12;
    text(ctx, '!', lureX, lureY - 56, 64 * pop, '#ffd76a', 'center');
    text(ctx, 'STRIKE!  Space / Click', lureX, lureY - 104, 25, '#ffffff', 'center');
  }
}

function drawHud(ctx, g, t) {
  panel(ctx, 430, 12, 570, 52, 'rgba(3,14,30,0.82)');
  text(ctx, `Day ${g.day}`, 456, 39, 24);
  text(ctx, `🎣 Catch ${g.catches} / ${g.quota}`, 548, 39, 24, g.catches >= g.quota ? '#7df2a8' : '#eaf6ff');
  text(ctx, `🪙 ${g.coins}`, 752, 39, 24, '#ffd76a');
  text(ctx, `Casts ${g.castsLeft}`, 852, 39, 24);
  // depth ruler, right edge
  const rx = 1246;
  ctx.strokeStyle = 'rgba(191,233,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(rx, depthToY(0)); ctx.lineTo(rx, depthToY(MAX_DEPTH)); ctx.stroke();
  for (let d = 50; d <= MAX_DEPTH; d += 50) {
    const y = depthToY(d);
    ctx.beginPath(); ctx.moveTo(rx - 9, y); ctx.lineTo(rx, y); ctx.stroke();
    text(ctx, `${d}m`, rx - 14, y, 15, '#9fd4f2', 'right', 'normal');
  }
  const cur = g.state === 'aim' ? g.targetDepth : g.lure.depth;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(rx + 2, depthToY(cur)); ctx.lineTo(rx + 16, depthToY(cur) - 8); ctx.lineTo(rx + 16, depthToY(cur) + 8);
  ctx.closePath(); ctx.fill();
  // zone names down the left wall
  for (const z of ZONES) {
    text(ctx, z.name.toUpperCase(), 18, depthToY((z.from + z.to) / 2), 15, 'rgba(159,212,242,0.75)', 'left', 'normal');
  }
  // message ribbon
  if (g.messageIn > 0 && g.state !== 'title') {
    panel(ctx, 420, 72, 620, 42, 'rgba(3,14,30,0.78)');
    text(ctx, g.message, 730, 94, 20, '#ffe9a8', 'center', 'normal');
  }
  // controls footer
  if (g.state !== 'reel') text(ctx, '↑↓ depth · ←→ steer · SPACE cast / strike / hold to reel · L log · B shop · M sound',
    640, 706, 17, 'rgba(191,233,255,0.85)', 'center', 'normal');
  if (g.state === 'reel') drawTensionBar(ctx, g, t);
}

function drawTensionBar(ctx, g, t) {
  const x = 330, y = 640, w = 620, h = 30;
  panel(ctx, x - 16, y - 54, w + 32, h + 74, 'rgba(3,14,30,0.88)');
  text(ctx, g.surge > 0 ? '⚠ SURGE — EASE OFF!' : `REELING ${g.fish.species.name} · ${Math.round(g.lure.depth)} m`,
    640, y - 34, 22, g.surge > 0 ? '#ff9a8a' : '#ffe9a8', 'center');
  rr(ctx, x, y, w, h, 9); ctx.fillStyle = '#10283f'; ctx.fill();
  const safeX = x + w * TENSION.safeLo / 110, safeW = w * (safeHi(g) - TENSION.safeLo) / 110;
  ctx.fillStyle = 'rgba(63,220,140,0.55)';
  ctx.fillRect(safeX, y + 3, safeW, h - 6);
  text(ctx, 'SAFE', safeX + safeW / 2, y + h / 2, 15, '#d8ffe9', 'center');
  const dangerX = x + w * snapAt(g) / 110;
  ctx.fillStyle = '#ff5c4d'; ctx.fillRect(dangerX - 3, y - 4, 6, h + 8);
  text(ctx, 'SNAP', dangerX, y + h + 16, 14, '#ff9a8a', 'center');
  const tx = x + w * Math.min(110, g.tension) / 110;
  ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(tx, y - 8); ctx.lineTo(tx - 11, y - 24); ctx.lineTo(tx + 11, y - 24); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  rr(ctx, x, y, w, h, 9); ctx.strokeStyle = 'rgba(191,233,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawButtons(ctx, g, hoverId) {
  for (const b of buttonsFor(g)) {
    const hot = b.id === hoverId;
    const gold = ['cast', 'start', 'continue', 'nextday'].includes(b.id);
    rr(ctx, b.x, b.y, b.w, b.h, 13);
    ctx.fillStyle = gold ? (hot ? '#ffcf5c' : '#f5b93f') : (hot ? 'rgba(23,58,99,0.95)' : 'rgba(6,26,48,0.9)');
    ctx.fill();
    ctx.strokeStyle = gold ? '#ffe9a8' : 'rgba(127,208,255,0.7)';
    ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, gold ? 27 : 20, gold ? '#2a1802' : '#eaf6ff', 'center');
  }
}

function drawTitle(ctx, g, t) {
  ctx.fillStyle = 'rgba(1,6,18,0.42)'; ctx.fillRect(0, 0, W, H);
  text(ctx, '🏮 DEEP LANTERN ABYSS', 640, 196, 76, '#ffd76a', 'center');
  text(ctx, 'Fish the glowing dark, 0 to 400 metres down.', 640, 256, 29, '#eaf6ff', 'center', 'normal');
  panel(ctx, 340, 292, 600, 150);
  const lines = [
    '↑ ↓  choose your depth      ← →  steer the sinking lure',
    'SPACE  cast · strike on the ! · hold to reel',
    'Keep tension in the green. Dodge jellies. Sell the glow,',
    'buy Glow Lure · Abyss Jelly · Deep Crystal · Lantern Oil.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 322 + i * 32, 21, '#cfe9ff', 'center', 'normal'));
  text(ctx, `Day 1 quota: ${g.quota} fish in ${g.castsLeft} casts`, 640, 468 - 34, 21, '#ffe9a8', 'center', 'normal');
}

function drawCaught(ctx, g, t) {
  const c = g.lastCatch;
  if (!c) return;
  panel(ctx, 390, 196, 500, 330, 'rgba(4,20,40,0.94)');
  text(ctx, '✦ LANDED! ✦', 640, 238, 34, '#ffd76a', 'center');
  drawFish(ctx, c.species, 640, 330, 1, 1.9, t);
  text(ctx, c.species.name, 640, 408, 36, '#ffffff', 'center');
  text(ctx, `${c.kg} kg · sold for 🪙 ${c.value}`, 640, 448, 25, '#ffd76a', 'center');
  text(ctx, c.species.note, 640, 482, 20, '#bfe9ff', 'center', 'normal');
  text(ctx, `Catch ${g.catches} / ${g.quota} · coins 🪙 ${g.coins}`, 640, 512, 20, '#eaf6ff', 'center', 'normal');
}

function drawDayEnd(ctx, g) {
  panel(ctx, 340, 150, 600, 380, 'rgba(4,20,40,0.94)');
  const met = g.catches >= g.quota;
  text(ctx, `🌙 DAY ${g.day} ${met ? '— QUOTA MET!' : '— LANTERN DIES'}`, 640, 198, 38, met ? '#7df2a8' : '#ffd76a', 'center');
  text(ctx, `Caught ${g.catches} / ${g.quota} fish · earned 🪙 ${g.dayCoins} today`, 640, 248, 25, '#eaf6ff', 'center');
  text(ctx, `Coins in purse: 🪙 ${g.coins} · lifetime 🪙 ${g.totalCoins}`, 640, 286, 22, '#ffd76a', 'center');
  if (g.best) text(ctx, `Best catch: ${g.best.name}, 🪙 ${g.best.value} at ${g.best.depth} m`, 640, 324, 22, '#bfe9ff', 'center', 'normal');
  text(ctx, 'TODAY\u2019S LOG', 640, 368, 20, '#9fd4f2', 'center');
  g.log.filter((e) => e.day === g.day).slice(0, 4).forEach((e, i) => {
    text(ctx, `${e.name} · ${e.kg} kg · ${e.depth} m · 🪙 ${e.value}`, 640, 400 + i * 30, 20, '#eaf6ff', 'center', 'normal');
  });
}

function drawPanel(ctx, g) {
  panel(ctx, 200, 84, 880, 560, 'rgba(3,16,34,0.96)');
  if (g.panel === 'shop') {
    text(ctx, '⚖ LANTERN SHOP', 640, 122, 36, '#ffd76a', 'center');
    text(ctx, `Purse 🪙 ${g.coins} · fish sell themselves into the log the moment they land`, 640, 158, 20, '#bfe9ff', 'center', 'normal');
    UPGRADES.forEach((u, i) => {
      const y = 196 + i * 104;
      const level = g.levels[u.id];
      panel(ctx, 240, y - 8, 800, 92, 'rgba(10,34,60,0.9)');
      text(ctx, `${u.icon} ${u.name}`, 268, y + 20, 27, '#ffffff');
      text(ctx, '●'.repeat(level) + '○'.repeat(u.max - level), 268, y + 54, 20, '#ffd76a');
      text(ctx, u.blurb, 470, y + 38, 19, '#bfe9ff', 'left', 'normal');
      const price = level >= u.max ? 'MAX' : `🪙 ${upgradePrice(u, level)}`;
      text(ctx, `[${i + 1}] ${price}`, 852, y + 22, 22, level >= u.max ? '#7df2a8' : '#ffd76a', 'right');
    });
  } else {
    text(ctx, '☰ CATCH LOG', 640, 122, 36, '#ffd76a', 'center');
    text(ctx, `Day ${g.day} · Catch ${g.catches} / ${g.quota} · earned today 🪙 ${g.dayCoins} · purse 🪙 ${g.coins}`,
      640, 158, 21, '#bfe9ff', 'center', 'normal');
    if (!g.log.length) text(ctx, 'No fish yet. The deep is patient; be less so.', 640, 300, 24, '#eaf6ff', 'center', 'normal');
    g.log.slice(0, 11).forEach((e, i) => {
      const y = 202 + i * 38;
      ctx.fillStyle = e.glow; ctx.shadowColor = e.glow; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(290, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      text(ctx, e.name, 318, y, 22, '#ffffff');
      text(ctx, `Day ${e.day} · ${e.depth} m · ${e.kg} kg`, 640, y, 20, '#bfe9ff', 'center', 'normal');
      text(ctx, `🪙 ${e.value}`, 990, y, 22, '#ffd76a', 'right');
    });
  }
  text(ctx, 'Esc / ✕ to close', 640, 622, 17, 'rgba(191,233,255,0.8)', 'center', 'normal');
}

export function render(ctx, g, hoverId = null) {
  const t = g.time;
  ctx.clearRect(0, 0, W, H);
  const { rodTip, lantern } = drawSkyAndBoat(ctx, g, t);
  drawSea(ctx, g, t, lantern);
  for (const a of g.ambient) {
    const depthFade = a.depth > lightDepth(g) + 60 ? 0.45 : 0.9;
    drawFish(ctx, a.species, a.x, depthToY(a.depth) + Math.sin(t * 1.6 + a.phase) * 6, a.dir, 0.72, t + a.phase, depthFade);
  }
  drawJellies(ctx, g, t);
  if (g.fish && ['wait', 'bite', 'reel'].includes(g.state)) {
    const scale = g.state === 'reel' ? 1.55 : 1.15;
    drawFish(ctx, g.fish.species, g.fish.x, depthToY(g.fish.depth), g.fish.dir, scale, t);
    if (g.state === 'reel') {
      text(ctx, g.fish.species.name, g.fish.x, depthToY(g.fish.depth) - 58, 23, '#ffe9a8', 'center');
    }
  }
  drawLineAndLure(ctx, g, t, rodTip);
  drawHud(ctx, g, t);
  drawBoat(ctx, g, t);
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 9;
  text(ctx, '🏮 DEEP LANTERN ABYSS', 26, 30, 24, '#ffd76a');
  ctx.shadowBlur = 0;
  if (g.state === 'title') drawTitle(ctx, g, t);
  if (g.state === 'caught' && !g.panel) drawCaught(ctx, g, t);
  if (g.state === 'dayend' && !g.panel) drawDayEnd(ctx, g);
  if (g.panel) drawPanel(ctx, g);
  drawButtons(ctx, g, hoverId);
}
