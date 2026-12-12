// Canvas rendering: bright parchment atlas look, big legible type, cards
// that look like cards and foes drawn from shapes (no image assets at all).
import { CARDS, describeCard } from './data-cards.js';
import { STATUS_INFO } from './combat.js';

export const W = 1280, H = 720;
export const INK = '#241a3d';
const RARITY = { common: '#8a93a6', uncommon: '#1a86c9', rare: '#d4a017' };
const TYPE_COLOR = { attack: '#c9184a', skill: '#1a86c9', power: '#8e44ad' };

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function text(ctx, s, x, y, size = 18, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
export function wrap(ctx, s, size, maxW, weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
export function panel(ctx, x, y, w, h, fill = '#fffbe9', stroke = '#241a3d', lw = 3) {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke();
}
export function shadowPanel(ctx, x, y, w, h, fill = '#fffbe9') {
  rr(ctx, x + 5, y + 7, w, h, 16); ctx.fillStyle = 'rgba(36,26,61,0.25)'; ctx.fill();
  panel(ctx, x, y, w, h, fill);
}

// Buttons register hitboxes on state each frame; main.js dispatches clicks.
export function button(ctx, state, x, y, w, h, label, action, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  const fill = opts.disabled ? '#c9c4d8' : hover ? (opts.hover || '#ffd166') : (opts.fill || '#ffffff');
  rr(ctx, x, y + (hover && !opts.disabled ? -2 : 0), w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (hover && !opts.disabled ? -2 : 0), opts.size || 19,
    opts.disabled ? '#6b6486' : (opts.color || INK), 'center', 800);
  if (!opts.disabled) state.buttons.push({ x, y, w, h, action });
  return hover;
}

export function background(ctx, act, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, act.sky); g.addColorStop(0.62, act.bg); g.addColorStop(1, act.bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun, drifting clouds, layered hills, ground band.
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(1150, 92, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 300 + t * 12) % 1500) - 110, cy = 56 + (i % 3) * 44;
    ctx.beginPath(); ctx.ellipse(cx, cy, 62, 20, 0, 0, 7); ctx.ellipse(cx + 40, cy + 6, 44, 16, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = act.hill;
  ctx.beginPath(); ctx.moveTo(0, 470);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 470 - Math.sin(x / 170 + act.name.length) * 46 - 26);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = act.ground; ctx.fillRect(0, 618, W, H - 618);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 618, W, 5);
}

export function drawCard(ctx, x, y, w, h, inst, opts = {}) {
  const card = CARDS[inst.id];
  const lift = opts.lift || 0;
  y -= lift;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h); x = 0; y = 0; }
  rr(ctx, x + 4, y + 6, w, h, 14); ctx.fillStyle = 'rgba(36,26,61,0.3)'; ctx.fill();
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = '#fffdf4'; ctx.fill();
  ctx.lineWidth = opts.selected ? 6 : 4;
  ctx.strokeStyle = opts.selected ? '#ffd166' : inst.up ? '#d4a017' : RARITY[card.rarity];
  ctx.stroke();
  // Name band
  rr(ctx, x + 5, y + 5, w - 10, 34, 9); ctx.fillStyle = TYPE_COLOR[card.type]; ctx.fill();
  let nameSize = (card.name.length > 20 ? 13.5 : card.name.length > 15 ? 15 : 17) * (w / 168);
  const label = card.name + (inst.up ? '+' : '');
  ctx.font = `800 ${nameSize}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(label).width > w - 62 && nameSize > 9) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px "Segoe UI", system-ui, sans-serif`;
  }
  text(ctx, label, x + w / 2 + 15, y + 23, nameSize, '#ffffff', 'center', 800);
  // Cost orb
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 19, 0, 7);
  ctx.fillStyle = opts.unaffordable ? '#b8b2cc' : '#ffd166'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, String(card.cost), x + 22, y + 23, 21, INK, 'center', 900);
  // Art window: hue gradient, motif glyph, orbiting shapes
  const ax = x + 10, ay = y + 46, aw = w - 20, ah = h * 0.34;
  const g = ctx.createLinearGradient(ax, ay, ax + aw, ay + ah);
  g.addColorStop(0, `hsl(${card.hue} 85% 78%)`); g.addColorStop(1, `hsl(${(card.hue + 50) % 360} 80% 58%)`);
  rr(ctx, ax, ay, aw, ah, 10); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); rr(ctx, ax, ay, aw, ah, 10); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(ax + ((i * 47 + card.hue) % aw), ay + ((i * 29 + 14) % ah), 7 + (i % 3) * 4, 0, 7); ctx.fill();
  }
  text(ctx, card.motif, ax + aw / 2, ay + ah / 2 + 2, ah * 0.78, 'rgba(36,26,61,0.88)', 'center', 900);
  ctx.restore();
  // Type line + rules text
  text(ctx, `${card.type.toUpperCase()} · ${card.rarity}`, x + w / 2, ay + ah + 15, 12.5 * (w / 168), TYPE_COLOR[card.type], 'center', 800);
  let ty = ay + ah + 34;
  const fs = 14.5 * (w / 168);
  for (const line of describeCard(card, inst.up)) {
    for (const wl of wrap(ctx, line, fs, w - 22)) {
      if (ty > y + h - 12) break;
      text(ctx, wl, x + w / 2, ty, fs, INK, 'center', 600);
      ty += fs + 3.5;
    }
  }
  if (opts.unaffordable) { rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(90,84,120,0.35)'; ctx.fill(); }
  if (opts.keyLabel) {
    ctx.beginPath(); ctx.arc(x + w - 16, y + h - 16, 13, 0, 7);
    ctx.fillStyle = INK; ctx.fill();
    text(ctx, opts.keyLabel, x + w - 16, y + h - 15, 14, '#fff', 'center', 800);
  }
  ctx.restore();
}

export function statusChips(ctx, entries, x, y, align = 'center') {
  // entries: [[key, value], ...] with value > 0
  const shown = entries.filter(([, v]) => v > 0);
  if (!shown.length) return;
  const widths = shown.map(([k, v]) => 34 + STATUS_INFO[k].label.length * 8.5 + String(v).length * 9);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let cx = align === 'center' ? x - total / 2 : x;
  shown.forEach(([k, v], i) => {
    rr(ctx, cx, y, widths[i], 26, 13);
    ctx.fillStyle = STATUS_INFO[k].color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, `${STATUS_INFO[k].label} ${v}`, cx + widths[i] / 2, y + 14, 14, '#ffffff', 'center', 800);
    cx += widths[i] + 6;
  });
}

export function hpBar(ctx, x, y, w, hp, maxhp, block = 0) {
  rr(ctx, x, y, w, 24, 8); ctx.fillStyle = '#3a2f5e'; ctx.fill();
  const frac = Math.max(0, hp / maxhp);
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 20, 6);
    ctx.fillStyle = frac > 0.5 ? '#2ecc71' : frac > 0.25 ? '#f5b041' : '#e05252'; ctx.fill();
  }
  text(ctx, `${hp} / ${maxhp}`, x + w / 2, y + 13, 15, '#ffffff', 'center', 800);
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x + w + 20, y + 12, 17, 0, 7);
    ctx.fillStyle = '#1a86c9'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, String(block), x + w + 20, y + 13, 15, '#fff', 'center', 900);
  }
}

// Foe portraits: one shape family per species, bobbing, big eyes, readable.
export function drawFoe(ctx, foe, x, y, s, t, hurtFlash = 0) {
  const bob = Math.sin(t * 2.4 + x) * 5;
  y += bob;
  const hue = foe.def.hue;
  const body = `hsl(${hue} 70% 62%)`, dark = `hsl(${hue} 65% 42%)`, light = `hsl(${hue} 85% 82%)`;
  ctx.save(); ctx.translate(x, y);
  // ground shadow
  ctx.fillStyle = 'rgba(36,26,61,0.25)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.95 - bob, s * 0.72, s * 0.16, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  const shape = foe.def.shape;
  const circle = (cx, cy, r, fill) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  const ellipse = (cx, cy, rx, ry, fill, rot = 0) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  if (shape === 'bat' || shape === 'dragon' || shape === 'ghost') {
    // wings
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.3, -s * 0.2);
      ctx.quadraticCurveTo(dir * s * 1.25, -s * 0.95, dir * s * 1.15, -s * 0.1);
      ctx.quadraticCurveTo(dir * s * 0.8, -s * 0.35, dir * s * 0.62, s * 0.05);
      ctx.quadraticCurveTo(dir * s * 0.45, -s * 0.2, dir * s * 0.3, s * 0.25);
      ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    }
  }
  if (shape === 'spider') {
    ctx.lineWidth = 7; ctx.strokeStyle = dark;
    for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(dir * s * 0.4, -s * 0.1 + i * s * 0.18);
      ctx.lineTo(dir * s * 1.05, -s * 0.55 + i * s * 0.38); ctx.stroke();
    }
    ctx.lineWidth = 4; ctx.strokeStyle = INK;
  }
  if (shape === 'serpent') {
    ellipse(0, s * 0.62, s * 0.78, s * 0.34, dark);
    ellipse(-s * 0.1, s * 0.3, s * 0.6, s * 0.3, body);
    ellipse(s * 0.08, -s * 0.12, s * 0.44, s * 0.42, body);
  } else if (shape === 'golem') {
    rr(ctx, -s * 0.72, -s * 0.55, s * 1.44, s * 1.5, 18); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    rr(ctx, -s * 0.72, s * 0.05, s * 1.44, 8, 4); ctx.fillStyle = dark; ctx.fill();
    circle(-s * 0.85, s * 0.35, s * 0.3, dark); circle(s * 0.85, s * 0.35, s * 0.3, dark);
  } else if (shape === 'ghost') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, s * 0.85);
    ctx.lineTo(-s * 0.62, -s * 0.25);
    ctx.quadraticCurveTo(0, -s * 1.15, s * 0.62, -s * 0.25);
    ctx.lineTo(s * 0.62, s * 0.85);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(s * (0.46 - i * 0.31), s * 0.6, s * (0.31 - i * 0.31), s * 0.85);
    ctx.closePath(); ctx.fillStyle = light; ctx.fill(); ctx.stroke();
  } else if (shape === 'shroom') {
    ellipse(0, s * 0.35, s * 0.52, s * 0.62, light);
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.85, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    circle(-s * 0.38, -s * 0.55, s * 0.13, '#fff'); circle(s * 0.3, -s * 0.72, s * 0.1, '#fff'); circle(s * 0.05, -s * 0.38, s * 0.09, '#fff');
  } else if (shape === 'crab') {
    ellipse(0, s * 0.25, s * 0.85, s * 0.55, body);
    circle(-s * 1.0, -s * 0.35, s * 0.34, dark); circle(s * 1.0, -s * 0.35, s * 0.34, dark);
    ctx.lineWidth = 6; ctx.strokeStyle = dark;
    for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(dir * s * 0.7, s * 0.55); ctx.lineTo(dir * s * 1.05, s * (0.75 + i * 0.12)); ctx.stroke();
    }
    ctx.lineWidth = 4; ctx.strokeStyle = INK;
  } else {
    ellipse(0, s * 0.18, s * 0.68, s * 0.78, body); // main body
    ellipse(0, s * 0.48, s * 0.42, s * 0.42, light); // belly
  }
  // Headgear per species
  if (shape === 'knight') {
    rr(ctx, -s * 0.5, -s * 1.02, s * 1.0, s * 0.62, 14); ctx.fillStyle = '#c7cede'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark; ctx.fillRect(-s * 0.5, -s * 0.62, s * 1.0, s * 0.14);
    ctx.beginPath(); ctx.moveTo(0, -s * 1.02); ctx.quadraticCurveTo(s * 0.5, -s * 1.5, s * 0.72, -s * 1.05);
    ctx.quadraticCurveTo(s * 0.3, -s * 1.12, 0, -s * 0.95); ctx.fillStyle = '#e05252'; ctx.fill(); ctx.stroke();
    rr(ctx, s * 0.52, -s * 0.1, s * 0.5, s * 0.85, 12); ctx.fillStyle = '#8a93a6'; ctx.fill(); ctx.stroke();
    text(ctx, '★', s * 0.77, s * 0.32, s * 0.42, '#ffd166', 'center', 900);
  }
  if (shape === 'mage') {
    ctx.beginPath(); ctx.moveTo(-s * 0.72, -s * 0.52); ctx.lineTo(s * 0.15, -s * 1.55); ctx.lineTo(s * 0.62, -s * 0.52);
    ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    ellipse(0, -s * 0.5, s * 0.78, s * 0.16, dark);
    text(ctx, '★', s * 0.05, -s * 0.95, s * 0.4, '#ffd166', 'center', 900);
  }
  if (shape === 'imp' || shape === 'dragon') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * s * 0.34, -s * 0.55);
      ctx.quadraticCurveTo(dir * s * 0.75, -s * 1.05, dir * s * 0.5, -s * 1.28);
      ctx.quadraticCurveTo(dir * s * 0.52, -s * 0.8, dir * s * 0.14, -s * 0.62);
      ctx.closePath(); ctx.fillStyle = '#fff3d6'; ctx.fill(); ctx.stroke();
    }
  }
  if (shape === 'wolf') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * s * 0.55, -s * 0.42); ctx.lineTo(dir * s * 0.62, -s * 1.0); ctx.lineTo(dir * s * 0.18, -s * 0.66);
      ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    }
    ellipse(0, s * 0.12, s * 0.34, s * 0.24, light);
  }
  if (shape === 'bat') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * s * 0.4, -s * 0.5); ctx.lineTo(dir * s * 0.55, -s * 1.05); ctx.lineTo(dir * s * 0.12, -s * 0.68);
      ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    }
  }
  // Eyes + mouth (angry brows: these foes mean business)
  const ey = shape === 'shroom' ? s * 0.22 : -s * 0.22;
  for (const dir of [-1, 1]) {
    circle(dir * s * 0.26, ey, s * 0.13, '#ffffff');
    circle(dir * s * 0.26, ey + s * 0.02, s * 0.065, INK);
    ctx.beginPath(); ctx.moveTo(dir * s * 0.42, ey - s * 0.24); ctx.lineTo(dir * s * 0.12, ey - s * 0.13);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4;
  }
  ctx.beginPath(); ctx.arc(0, ey + s * 0.42, s * 0.16, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
  // Fangs
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(dir * s * 0.14, ey + s * 0.3); ctx.lineTo(dir * s * 0.09, ey + s * 0.46); ctx.lineTo(dir * s * 0.03, ey + s * 0.3);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  }
  if (hurtFlash > 0) {
    ctx.globalAlpha = Math.min(0.55, hurtFlash);
    ellipse(0, 0, s * 0.85, s * 0.95, '#ffffff');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// The cartographer hero, seen from the side of the road.
export function drawHero(ctx, x, y, s, t) {
  const bob = Math.sin(t * 2.2) * 4;
  y += bob;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(36,26,61,0.25)';
  ctx.beginPath(); ctx.ellipse(0, s * 1.02 - bob, s * 0.66, s * 0.15, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  // Cloak
  ctx.beginPath();
  ctx.moveTo(-s * 0.62, s * 0.95); ctx.quadraticCurveTo(-s * 0.78, -s * 0.2, -s * 0.3, -s * 0.62);
  ctx.lineTo(s * 0.34, -s * 0.62); ctx.quadraticCurveTo(s * 0.72, s * 0.1, s * 0.58, s * 0.95);
  ctx.closePath(); ctx.fillStyle = '#1e7a8c'; ctx.fill(); ctx.stroke();
  // Face + hood
  ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.46, 0, 7); ctx.fillStyle = '#ffd9b3'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -s * 0.58, s * 0.52, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(s * 0.1, -s * 1.28, -s * 0.42, -s * 0.9);
  ctx.closePath(); ctx.fillStyle = '#14606e'; ctx.fill(); ctx.stroke();
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(dir * s * 0.17, -s * 0.5, s * 0.055, 0, 7); ctx.fillStyle = INK; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.13, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  // Atlas book in hand + lantern
  rr(ctx, s * 0.34, s * 0.08, s * 0.52, s * 0.66, 6); ctx.fillStyle = '#fffbe9'; ctx.fill(); ctx.stroke();
  rr(ctx, s * 0.34, s * 0.08, s * 0.14, s * 0.66, 6); ctx.fillStyle = '#c9184a'; ctx.fill();
  text(ctx, '★', s * 0.68, s * 0.42, s * 0.34, '#d4a017', 'center', 900);
  ctx.beginPath(); ctx.arc(-s * 0.72, s * 0.28, s * 0.2, 0, 7); ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.stroke();
  text(ctx, '☀', -s * 0.72, s * 0.3, s * 0.26, '#b34a12', 'center', 900);
  ctx.restore();
}
