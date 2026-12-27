// Todo el dibujo del juego. Convención: coordenadas locales con y hacia abajo, contorno de tinta.
import { INK, MILK, W, WALL, ZLEN, ZONES, zoneIx } from './data.js';
const TAU = 6.283185, { sin, cos, abs, max, min, floor, hypot, atan2 } = Math;
const h1 = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };

export function pen(c, fill, lw = 3, stroke = INK) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
export function circ(c, x, y, r, fill, lw = 3, s) { c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); pen(c, fill, lw, s); }
function ell(c, x, y, a, b, fill, lw = 3, rot = 0) { c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), rot, 0, TAU); pen(c, fill, lw); }
function spikes(c, r0, r1, n, fill, rot = 0, lw = 3) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, r = i % 2 ? r0 : r1; c.lineTo(cos(a) * r, sin(a) * r); } c.closePath(); pen(c, fill, lw); }
function eye(c, x, y, r, lx = 0, ly = 0, lid = 0) { circ(c, x, y, r, MILK, 2); circ(c, x + lx * r * .4, y + ly * r * .4, r * .45, INK, 0); if (lid) { c.beginPath(); c.moveTo(x - r * 1.3, y - r * 1.1 * (lid > 0 ? 1 : .2)); c.lineTo(x + r * 1.3, y - r * 1.1 * (lid > 0 ? .2 : 1)); pen(c, 0, 3); } }

// ================= PULPO =================
const mimicC = t => { const h = (t * 40) % 360; return { c: `hsl(${h} 85% 62%)`, d: `hsl(${h} 70% 42%)`, l: `hsl(${h} 95% 82%)` }; };
export function skinAt(s, t) { return s.mimic ? { ...s, ...mimicC(t) } : s; }

// arms: arreglo de brazos; cada uno es una lista de puntos [x,y] en coordenadas ya convertidas (y abajo)
export function arms(c, list, s) {
  const pass = (add, col) => {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const a of list) for (let i = 0; i < a.length - 1; i++) {
      c.lineWidth = 9.5 * (1 - i / a.length * .72) + add; c.beginPath(); c.moveTo(a[i][0], a[i][1]);
      const n = a[i + 1]; c.lineTo(n[0], n[1]); c.stroke();
    }
  };
  pass(5, INK); pass(0, s.c);
  c.fillStyle = s.l; for (const a of list) for (let i = 1; i < a.length - 1; i += 1) { c.beginPath(); c.arc(a[i][0], a[i][1], 1.9 - i * .2, 0, TAU); c.fill(); }
}
// o: {rot, sx, sy, lx, ly, blink, mood:'ok|wow|ouch|joy', t}
export function octo(c, o, s, hat) {
  c.save(); c.rotate(o.rot || 0); c.scale(o.sx || 1, o.sy || 1);
  c.beginPath(); c.moveTo(-13, 11); c.bezierCurveTo(-19, 4, -25, -10, -19, -23); c.bezierCurveTo(-12, -37, 12, -37, 19, -23); c.bezierCurveTo(25, -10, 19, 4, 13, 11); c.bezierCurveTo(8, 17, -8, 17, -13, 11); c.closePath();
  pen(c, s.c, 0); c.save(); c.clip();
  ell(c, 13, -6, 15, 30, s.d, 0, .25); ell(c, -3, -10, 18, 32, s.c, 0, .1);
  if (s.rings) for (const [x, y, r] of [[-10, -23, 4], [6, -27, 4.5], [13, -14, 3.5], [-15, -11, 3]]) { circ(c, x, y, r, s.d, 0); c.lineWidth = 2; c.strokeStyle = s.l; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  else { ell(c, -10, -24, 5, 8, s.l, 0, .5); circ(c, 9, -27, 2.4, s.d, 0); circ(c, 14, -20, 1.8, s.d, 0); }
  if (s.shine) { const k = ((o.t * .7) % 2.4) * 40 - 40; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(k, -40); c.lineTo(k + 9, -40); c.lineTo(k - 7, 20); c.lineTo(k - 16, 20); c.fill(); }
  c.restore();
  c.beginPath(); c.moveTo(-13, 11); c.bezierCurveTo(-19, 4, -25, -10, -19, -23); c.bezierCurveTo(-12, -37, 12, -37, 19, -23); c.bezierCurveTo(25, -10, 19, 4, 13, 11); c.bezierCurveTo(8, 17, -8, 17, -13, 11); c.closePath(); pen(c, 0, 3);
  // ojos: la pupila queda siempre horizontal respecto del mundo, como en los pulpos reales
  const er = o.mood === 'wow' ? 8.2 : 7;
  for (const k of [-1, 1]) {
    const x = k * 9, y = 0;
    if (o.mood === 'ouch') { c.beginPath(); c.moveTo(x - 5 * k, y - 4); c.lineTo(x + 3 * k, y); c.lineTo(x - 5 * k, y + 4); pen(c, 0, 3); continue; }
    if (o.mood === 'joy') { c.beginPath(); c.arc(x, y + 2, 5, Math.PI * 1.1, Math.PI * 1.9); pen(c, 0, 3); continue; }
    circ(c, x, y, er, MILK, 2.5);
    if (o.blink) { c.save(); c.beginPath(); c.arc(x, y, er, 0, TAU); c.clip(); c.fillStyle = s.c; c.fillRect(x - 10, y - 10, 20, 20); c.restore(); circ(c, x, y, er, 0, 2.5); continue; }
    c.save(); c.translate(x + (o.lx || 0) * 2.4, y + (o.ly || 0) * 2.4); c.rotate(-(o.rot || 0)); c.fillStyle = INK; c.beginPath(); c.roundRect(-4.2, -2.3, 8.4, 4.8, 2.3); c.fill(); c.restore();
  }
  c.beginPath(); if (o.mood === 'wow' || o.mood === 'ouch') { c.ellipse(0, 9.5, 2.4, 3, 0, 0, TAU); c.fillStyle = INK; c.fill(); } else { c.arc(0, 7.5, 3.2, .3, Math.PI - .3); pen(c, 0, 2.2); }
  c.translate(0, -31); hatDraw(c, hat, o.t || 0); c.restore();
}
function hatDraw(c, h, t) {
  if (h === 'limon') { c.rotate(.25); circ(c, 3, -5, 12, '#ffd12e'); circ(c, 3, -5, 9, '#fff6c4', 0); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 8; c.moveTo(3 + cos(a) * 9, -5 + sin(a) * 9); c.lineTo(3 - cos(a) * 9, -5 - sin(a) * 9); } pen(c, 0, 1.8, '#f0b400'); }
  else if (h === 'lana') { c.beginPath(); c.moveTo(-17, 5); c.bezierCurveTo(-17, -20, 17, -20, 17, 5); c.closePath(); pen(c, '#2c7da8'); c.beginPath(); c.roundRect(-19, 0, 38, 9, 4); pen(c, MILK); circ(c, 0, -15, 5, '#ffc22e'); }
  else if (h === 'chef') { c.beginPath(); c.moveTo(-12, 5); c.lineTo(-14, -8); c.bezierCurveTo(-26, -16, -14, -28, -7, -22); c.bezierCurveTo(-4, -32, 6, -32, 8, -22); c.bezierCurveTo(16, -28, 25, -15, 14, -8); c.lineTo(12, 5); c.closePath(); pen(c, '#fff'); c.beginPath(); c.moveTo(-13, -2); c.lineTo(13, -2); pen(c, 0, 2); }
  else if (h === 'boina') { ell(c, 4, -2, 20, 8, '#3a2478', 3, -.18); c.beginPath(); c.moveTo(3, -9); c.lineTo(5, -14); pen(c, 0, 3); }
  else if (h === 'bano') { c.beginPath(); c.moveTo(-19, 7); c.bezierCurveTo(-20, -14, 20, -14, 19, 7); c.closePath(); pen(c, '#ff8fb1'); for (const [x, y, k] of [[-10, -3, '#ffc22e'], [2, -7, '#fff'], [12, 0, '#5fd0c0']]) { for (let i = 0; i < 5; i++) circ(c, x + cos(i * 1.257) * 3.2, y + sin(i * 1.257) * 3.2, 2.4, k, 0); circ(c, x, y, 1.6, INK, 0); } }
  else if (h === 'vikingo') { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(14 * k, 0); c.quadraticCurveTo(30 * k, 0, 26 * k, -20); c.quadraticCurveTo(20 * k, -9, 12 * k, -9); c.closePath(); pen(c, MILK); } c.beginPath(); c.moveTo(-18, 6); c.bezierCurveTo(-18, -17, 18, -17, 18, 6); c.closePath(); pen(c, '#9fb0b8'); c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 6); pen(c, 0, 3); }
  else if (h === 'aleta') { c.beginPath(); c.moveTo(-13, 6); c.quadraticCurveTo(-8, -18, 12, -26); c.quadraticCurveTo(6, -8, 14, 6); c.closePath(); pen(c, '#7d8fa3'); }
  else if (h === 'corona') { c.beginPath(); c.moveTo(-15, 5); c.lineTo(-18, -14); c.lineTo(-8, -5); c.lineTo(0, -19); c.lineTo(8, -5); c.lineTo(18, -14); c.lineTo(15, 5); c.closePath(); pen(c, '#ffc22e'); circ(c, 0, -2, 2.6, '#e8412f', 0); }
}

// ================= RAMÓN =================
// origen: centro de la boca. ry = apertura vertical. below = cuánto dibujar hacia abajo.
export function ramonBack(c, o) {
  const { t, ry, look = 0, hat = 0, blink } = o, B = '#8a9a34', D = '#66741f', ty = -ry;
  c.save(); const sw = sin(t * 1.7) * 10;
  c.beginPath(); c.moveTo(0, ty - 60); c.bezierCurveTo(-10, ty - 150, 40 + sw, ty - 190, 74 + sw, ty - 140); pen(c, 0, 11); c.lineWidth = 5; c.strokeStyle = B; c.stroke();
  c.fillStyle = 'rgba(255,226,120,.22)'; c.beginPath(); c.arc(76 + sw, ty - 122, 40 + sin(t * 6) * 3, 0, TAU); c.fill(); circ(c, 76 + sw, ty - 122, 15, '#ffe27a'); circ(c, 71 + sw, ty - 127, 4, '#fff', 0);
  c.beginPath(); c.moveTo(-290, 400); c.bezierCurveTo(-290, ty - 10, -200, ty - 74, 0, ty - 74); c.bezierCurveTo(200, ty - 74, 290, ty - 10, 290, 400); c.lineTo(290, 1200); c.lineTo(-290, 1200); c.closePath(); pen(c, B, 4);
  for (const [x, y, r] of [[-60, -44, 9], [-30, -56, 6], [45, -48, 8], [10, -40, 5], [178, -4, 8], [-180, 0, 9]]) ell(c, x, ty + y, r * 1.3, r, D, 0);
  for (const k of [-1, 1]) {
    const x = k * 112, y = ty - 62; circ(c, x, y, 40, B, 4); circ(c, x, y, 28, MILK, 3);
    const lx = max(-1, min(1, (look - x) / 160)); circ(c, x + lx * 11, y - 9, 11, INK, 0); circ(c, x + lx * 11 + 4, y - 13, 3.5, '#fff', 0);
    c.save(); c.beginPath(); c.arc(x, y, 38, 0, TAU); c.clip(); c.beginPath(); const a = blink ? 60 : 0; c.moveTo(x - 50, y - 60); c.lineTo(x + 50, y - 60); c.lineTo(x + 50, y - (k > 0 ? 22 : 6) + a); c.lineTo(x - 50, y - (k > 0 ? 6 : 22) + a); c.closePath(); pen(c, D, 4); c.restore(); circ(c, x, y, 40, 0, 4);
  }
  if (hat === 1) { c.save(); c.translate(-10, ty - 74); c.rotate(-.08); c.beginPath(); c.moveTo(-42, 6); c.lineTo(-48, -26); c.quadraticCurveTo(0, -46, 48, -26); c.lineTo(42, 6); c.quadraticCurveTo(0, 14, -42, 6); pen(c, '#fff', 4); c.beginPath(); c.moveTo(-44, -6); c.quadraticCurveTo(0, 4, 44, -6); pen(c, 0, 6, '#2c7da8'); c.restore(); }
  if (hat === 2) { c.beginPath(); c.moveTo(-270, ty + 10); c.quadraticCurveTo(-112, ty - 62, 0, ty - 58); c.quadraticCurveTo(112, ty - 62, 270, ty + 10); pen(c, 0, 13); c.lineWidth = 7; c.strokeStyle = '#7a3324'; c.stroke(); for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 112, ty - 62, 42, 0, TAU); pen(c, 'rgba(255,255,255,.18)', 11); c.lineWidth = 6; c.strokeStyle = '#ffc22e'; c.stroke(); } }
  // boca
  ell(c, 0, 0, 188, ry, '#2a0a20', 5);
  c.save(); c.beginPath(); c.ellipse(0, 0, 186, ry, 0, 0, TAU); c.clip();
  ell(c, 0, ry * .9, 120, ry * .62 + 6, '#b8315a', 0); ell(c, 0, ry * 1.05, 90, ry * .5, '#d94a72', 0);
  for (let i = -5; i <= 5; i++) { const x = i * 34, y = -ry * Math.sqrt(max(0, 1 - (x / 188) ** 2)), L = min(ry * .75, 26 + (i & 1 ? 12 : 0)); c.beginPath(); c.moveTo(x - 15, y - 6); c.quadraticCurveTo(x - 4, y + L * .5, x, y + L); c.quadraticCurveTo(x + 6, y + L * .5, x + 15, y - 6); c.closePath(); pen(c, MILK, 3); }
  c.restore(); c.beginPath(); c.ellipse(0, 0, 188, ry, 0, Math.PI, TAU); pen(c, 0, 5); c.restore();
}
export function ramonFront(c, o) {
  const { ry, hat = 0, below = 500 } = o, B = '#8a9a34', D = '#66741f'; c.save();
  for (let i = -4; i <= 4; i++) { const x = i * 40 + 4, y = ry * Math.sqrt(max(0, 1 - (x / 188) ** 2)), L = min(ry * .8, 24 + (i & 1 ? 0 : 12)); c.beginPath(); c.moveTo(x - 16, y + 8); c.quadraticCurveTo(x - 6, y - L * .5, x + 2, y - L); c.quadraticCurveTo(x + 6, y - L * .5, x + 16, y + 8); c.closePath(); pen(c, MILK, 3); }
  c.beginPath(); c.moveTo(-188, 0); c.ellipse(0, 0, 188, ry, 0, Math.PI, 0, true); c.lineTo(300, -6); c.lineTo(300, below); c.lineTo(-300, below); c.lineTo(-300, -6); c.closePath(); c.save(); const sil = new Path2D(`M-290 ${below}V400C-290 ${-ry - 10} -200 ${-ry - 74} 0 ${-ry - 74}C200 ${-ry - 74} 290 ${-ry - 10} 290 400V${below}Z`); c.clip(sil); pen(c, B, 0); c.restore();
  c.beginPath(); c.ellipse(0, 0, 188, ry, 0, Math.PI, 0, true); pen(c, 0, 5);
  for (const [x, y, r] of [[-120, 46, 10], [-150, 80, 7], [130, 52, 9], [90, 86, 7], [0, 60, 8], [-40, 92, 6]]) ell(c, x, ry + y - 14, r * 1.3, r, D, 0);
  if (hat === 3) { c.beginPath(); c.arc(0, 90, 300, Math.PI, TAU); pen(c, 'rgba(255,255,255,.10)', 6, 'rgba(255,255,255,.75)'); c.beginPath(); c.arc(0, 90, 278, Math.PI * 1.13, Math.PI * 1.27); pen(c, 0, 9, 'rgba(255,255,255,.7)'); }
  c.restore();
}

// ================= BICHOS =================
export function ent(c, e, t, p, Z) {
  const s = e.s || 0;
  switch (e.k) {
    case 'medusa': {
      const q = sin(t * 4 + s), w = 18 + q * 2, hh = 17 - q * 2;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 6, 4); c.bezierCurveTo(i * 7 + sin(t * 3 + i + s) * 5, 14, i * 6 - sin(t * 3 + i) * 5, 20, i * 7 + sin(t * 2.4 + i * 2) * 4, 29 - abs(i) * 3); pen(c, 0, 5.5); c.lineWidth = 2.6; c.strokeStyle = '#ffe3f0'; c.stroke(); }
      c.beginPath(); c.moveTo(-w, 6); c.bezierCurveTo(-w - 2, -hh - 8, w + 2, -hh - 8, w, 6); for (let i = 0; i < 4; i++) { const x0 = w - i * w / 2; c.quadraticCurveTo(x0 - w / 4, 13, x0 - w / 2, 6); } c.closePath(); pen(c, '#ffc2dc'); ell(c, -6, -8, 5, 3, '#fff', 0, -.5); circ(c, -5, 0, 2, INK, 0); circ(c, 6, 0, 2, INK, 0); c.beginPath(); c.arc(.5, 1.5, 2.6, .2, 2.9); pen(c, 0, 1.6); break; }
    case 'burbuja': circ(c, 0, 0, 17 + sin(t * 3 + s), 'rgba(255,255,255,.42)', 3); c.beginPath(); c.arc(0, 0, 11, Math.PI * 1.05, Math.PI * 1.45); pen(c, 0, 4, '#fff'); break;
    case 'boya': c.rotate(sin(t * 1.5 + s) * .16); circ(c, 0, 0, 18, '#fff'); c.save(); c.beginPath(); c.arc(0, 0, 16.5, 0, TAU); c.clip(); c.fillStyle = '#ff5142'; c.fillRect(-20, -6, 40, 12); c.fillStyle = '#ff5142'; c.fillRect(-5, -20, 10, 14); c.restore(); circ(c, 0, -19, 4, '#ffc22e'); ell(c, -8, -10, 4, 2.4, '#fff', 0, -.6); break;
    case 'gaviota': { c.scale(e.f || 1, 1); const f = sin(t * 9 + s) * 12; c.beginPath(); c.moveTo(-3, -2); c.quadraticCurveTo(-14, -10 - f, -26, -4 - f); c.quadraticCurveTo(-14, 3 - f * .3, 4, 5); c.closePath(); pen(c, '#dfe9ee'); c.beginPath(); c.moveTo(-20, 3); c.quadraticCurveTo(-4, -13, 13, -5); c.quadraticCurveTo(19, 1, 11, 7); c.quadraticCurveTo(-4, 14, -20, 3); pen(c, '#fff'); c.beginPath(); c.moveTo(16, -3); c.lineTo(27, 1); c.lineTo(15, 4); c.closePath(); pen(c, '#ffb01f', 2.5); circ(c, 10, -2, 2, INK, 0); break; }
    case 'aero': { c.rotate(sin(t + s) * .06); const col = ['#ff5142', '#ffc22e', '#7a5bd0'][floor(s) % 3]; c.beginPath(); c.moveTo(-6, 22); c.lineTo(-4, 32); c.moveTo(6, 22); c.lineTo(4, 32); pen(c, 0, 2); c.beginPath(); c.roundRect(-7, 31, 14, 10, 3); pen(c, '#a5622f', 2.5); c.beginPath(); c.moveTo(-6, 23); c.bezierCurveTo(-34, 2, -24, -26, 0, -26); c.bezierCurveTo(24, -26, 34, 2, 6, 23); c.closePath(); pen(c, col); c.beginPath(); c.moveTo(-3, 23); c.bezierCurveTo(-15, 0, -10, -26, 0, -26); c.bezierCurveTo(10, -26, 15, 0, 3, 23); c.closePath(); pen(c, MILK, 2.5); break; }
    case 'ovni': c.rotate(sin(t * 2 + s) * .14); c.beginPath(); c.arc(0, -4, 12, Math.PI, 0); pen(c, '#bdf0ff'); circ(c, 0, -7, 4, '#7ed957', 2); circ(c, -1.4, -8, 1, INK, 0); circ(c, 1.6, -8, 1, INK, 0); ell(c, 0, 2, 23, 9, '#ff8fb1'); for (let i = -1; i <= 1; i++) circ(c, i * 11, 4, 2.6, (floor(t * 5) + i) % 3 ? '#fff' : '#ffd94d', 1.5); break;
    case 'globo': { const q = e.q || 0, r = e.r; if (e.shk) c.translate(sin(t * 60) * 1.5, 0); if (q > .1) spikes(c, r * .9, r + 9 * q, 13, INK, t * .3, 2); c.beginPath(); c.moveTo(r - 3, 0); c.lineTo(r + 9, -7); c.lineTo(r + 9, 7); c.closePath(); pen(c, '#ffb01f'); circ(c, 0, 0, r, q > .45 ? '#ff7a2e' : '#ffd34d'); c.save(); c.beginPath(); c.arc(0, 0, r - 1.5, 0, TAU); c.clip(); ell(c, 0, r * .9, r, r * .6, '#fff6d8', 0); c.restore(); eye(c, -r * .45, -r * .25, 4.6 + q * 1.5, -.5, 0, q > .45 ? -1 : 0); eye(c, r * .22, -r * .25, 4.6 + q * 1.5, -.5, 0, q > .45 ? 1 : 0); ell(c, -r * .15, r * .3, 3, 2 + q * 2, INK, 0); break; }
    case 'erizo': spikes(c, 9, e.r + 7, 13, INK, t * .4 + s, 3); circ(c, 0, 0, e.r - 4, '#5b1f4e', 0); eye(c, -4.5, -1, 4, 0, 0, -1); eye(c, 4.5, -1, 4, 0, 0, 1); circ(c, 0, 6, 1.6, Z.acc, 0); break;
    case 'dron': { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 8, -2); c.lineTo(k * 20, -9); pen(c, 0, 4); ell(c, k * 20, -13, 13 * abs(cos(t * 30 + k)) + 2, 2.4, '#fff', 2); } for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 8 - 4, 8); c.lineTo(i * 8, 19); c.lineTo(i * 8 + 4, 8); c.closePath(); pen(c, '#ff5142', 2.5); } c.beginPath(); c.roundRect(-14, -9, 28, 18, 7); pen(c, INK); circ(c, 0, 0, 5, floor(t * 4) % 2 ? '#ff5142' : '#ff9a82', 0); break; }
    case 'mina': spikes(c, e.r - 2, e.r + 8, 8, INK, t * .7 + s, 3); circ(c, 0, 0, e.r - 3, '#43306f', 0); circ(c, 0, 0, 5, floor(t * 3 + s) % 2 ? '#ff5142' : '#ffb0a0', 2.5); break;
    case 'pincho': { const n = max(3, Math.round((e.y1 - e.y0) / 17)), k = e.side ? -1 : 1, hh = (e.y1 - e.y0) / 2; for (let i = 0; i < n; i++) { const y = -hh + (i + .5) * (hh * 2 / n), l = 17 + h1(i + e.y0) * 7; c.beginPath(); c.moveTo(-6 * k, y - 9); c.lineTo(l * k, y + (h1(i * 3 + e.y0) - .5) * 8); c.lineTo(-6 * k, y + 9); c.closePath(); pen(c, INK, 3); c.beginPath(); c.moveTo((l - 7) * k, y - 1); c.lineTo((l - 1) * k, y); pen(c, 0, 3.4, Z.acc); } break; }
    case 'morena': {
      const k = e.side ? -1 : 1; ell(c, 0, 0, 10, 24, '#12061a', 3); if (e.st === 0) { if (e.t > .1 || e.t < -.6) { circ(c, 3 * k, -5, 3, '#ffe27a', 0); circ(c, 3 * k, 5, 3, '#ffe27a', 0); } break; }
      const l = e.len, wob = i => sin(i * .06 + t * 9) * 5 * min(1, l / 80); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= l - 12; i += 12) c.lineTo(i * k, wob(i)); pen(c, 0, 29); c.lineWidth = 23; c.strokeStyle = '#ffb01f'; c.stroke();
      for (let i = 10; i < l - 24; i += 18) circ(c, i * k, wob(i) + (i % 36 ? 5 : -5), 3.2, '#a34a1c', 0);
      c.save(); c.translate(l * k - 8 * k, wob(l)); c.scale(k, 1); const m = e.st === 2 ? 10 : 4;
      c.beginPath(); c.moveTo(-14, -14); c.quadraticCurveTo(8, -20, 26, -m); c.lineTo(2, 0); c.lineTo(24, m); c.quadraticCurveTo(6, 19, -14, 14); c.closePath(); pen(c, '#ffb01f'); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(8 + i * 6, -m * (.3 + i * .27)); c.lineTo(11 + i * 6, -m * (.3 + i * .27) + 5); c.lineTo(14 + i * 6, -m * (.4 + i * .27)); pen(c, '#fff', 1.6); } eye(c, 2, -10, 5, .6, 0, 1); c.restore();
      if (e.st === 1) { c.save(); c.translate(48 * k, -4); bang(c, t); c.restore(); } break; }
    case 'anzuelo': { const a = e.a || 0; c.beginPath(); c.moveTo(-sin(a) * e.len, -cos(a) * e.len); c.lineTo(-sin(a) * e.len, -cos(a) * e.len - 900); pen(c, 0, 2.5); c.save(); c.rotate(-a); c.beginPath(); c.moveTo(0, -e.len); c.lineTo(0, -16); pen(c, 0, 2.5); c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 4); c.arc(-9, 4, 9, 0, Math.PI * .95); pen(c, 0, 9); c.lineWidth = 4.5; c.strokeStyle = '#cfd6d8'; c.stroke(); c.beginPath(); c.moveTo(-24, 5); c.lineTo(-17, -6); c.lineTo(-12, 5); c.closePath(); pen(c, '#e8412f', 2.5); circ(c, 0, -18, 4, '#e8412f', 2.5); c.restore(); break; }
    case 'rayo': {
      if (e.bad) { c.beginPath(); c.moveTo(0, 8); let y = 8, i = 0; while (y < e.h) { y += 28; i++; c.lineTo((i % 2 ? 1 : -1) * (8 + h1(floor(t * 24) + i) * 8), min(y, e.h)); } pen(c, 0, 15); c.lineWidth = 8; c.strokeStyle = '#ffd94d'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); }
      else if (e.chg) { c.setLineDash([4, 12]); c.beginPath(); c.moveTo(0, 24); c.lineTo(0, e.h); c.lineWidth = 3; c.strokeStyle = `rgba(29,18,51,${.25 + e.chg * .5})`; c.stroke(); c.setLineDash([]); c.translate(sin(t * 50) * 2 * e.chg, 0); }
      c.beginPath(); c.moveTo(-32, 12); c.bezierCurveTo(-48, 10, -44, -12, -28, -12); c.bezierCurveTo(-26, -30, 2, -32, 8, -18); c.bezierCurveTo(24, -28, 42, -14, 34, -4); c.bezierCurveTo(48, 0, 44, 13, 30, 12); c.closePath(); pen(c, e.bad ? '#ffe27a' : '#5a6b8c'); eye(c, -9, -3, 5, 0, .6, -1); eye(c, 8, -3, 5, 0, .6, 1); break; }
    case 'satelite': c.rotate(-e.a); for (const k of [-1, 1]) { c.beginPath(); c.rect(k > 0 ? 18 : -e.len, -10, e.len - 18, 20); pen(c, '#e8412f'); for (let i = 26; i < e.len - 4; i += 12) { c.beginPath(); c.moveTo(k * i, -10); c.lineTo(k * i, 10); pen(c, 0, 2); } c.beginPath(); c.moveTo(k * e.len, -9); c.lineTo(k * (e.len + 11), 0); c.lineTo(k * e.len, 9); c.closePath(); pen(c, INK); } c.beginPath(); c.roundRect(-16, -14, 32, 28, 6); pen(c, INK); circ(c, 0, 0, 6, floor(t * 3) % 2 ? '#ffd94d' : '#fff', 0); break;
    case 'meteoro': { const a = atan2(500, e.dir * -250); c.rotate(a - Math.PI / 2); for (const [w, l, k] of [[13, 58, '#ff5142'], [8, 40, '#ffc22e']]) { c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(-w * .4, -l * .6, sin(t * 30) * 4, -l); c.quadraticCurveTo(w * .4, -l * .6, w, 0); pen(c, k, w > 10 ? 3 : 0); } spikes(c, 13, 18, 7, INK, t * 5); circ(c, -3, -2, 4, '#6b4c95', 0); circ(c, 5, 4, 2.6, '#6b4c95', 0); break; }
    case 'lata': c.rotate(sin(t * 2) * .12); glow(c, t); lata(c); break;
    case 'cafe': c.rotate(sin(t * 2.4) * .1); glow(c, t); c.beginPath(); c.arc(13, 2, 7, -1.4, 1.6); pen(c, 0, 8); c.lineWidth = 3.4; c.strokeStyle = '#fff'; c.stroke(); c.beginPath(); c.moveTo(-14, -10); c.lineTo(14, -10); c.quadraticCurveTo(13, 14, 5, 15); c.lineTo(-5, 15); c.quadraticCurveTo(-13, 14, -14, -10); c.closePath(); pen(c, '#fff'); ell(c, 0, -10, 14, 4.6, '#6b3417', 2.5); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 5, -18); c.quadraticCurveTo(k * 5 + sin(t * 4 + k) * 5, -24, k * 5, -30); pen(c, 0, 3, '#fff'); } break;
    case 'corazon': { const q = 1 + max(0, sin(t * 6)) * .1; glow(c, t); c.scale(q, q); heart(c, 0, 0, 15, '#ff5f7e'); break; }
  }
}
function glow(c, t) { c.save(); c.rotate(t * .5); c.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(-5, -20); c.lineTo(0, -40); c.lineTo(5, -20); c.fill(); } c.restore(); }
export function heart(c, x, y, r, f, lw = 3) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .9, y - r * 1.4, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.4, x + r * 1.7, y - r * .1, x, y + r); pen(c, f, lw); if (f) ell(c, x - r * .5, y - r * .4, r * .22, r * .14, 'rgba(255,255,255,.8)', 0, -.6); }
function lata(c) { c.beginPath(); c.roundRect(-22, -15, 44, 30, 9); pen(c, '#cfd6d8'); c.beginPath(); c.roundRect(-17, -10, 34, 20, 5); pen(c, '#ff5142', 2); ell(c, 0, 0, 8, 6, '#ffc22e', 2); circ(c, 0, -13, 4, '#eef2f3', 2.5); }
export function bang(c, t) { c.scale(1 + sin(t * 26) * .12, 1 + sin(t * 26) * .12); circ(c, 0, 0, 12, '#ff5142'); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-2, -7.5, 4, 8.5, 2); c.fill(); circ(c, 0, 5, 2.3, '#fff', 0); }

export function plat(c, p, t, Z) {
  const s = p.s || 0, r = p.r;
  if (p.k === 'base' || p.k === 'roca') { c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + s, q = r * (.95 + h1(i + s) * .14); c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); pen(c, Z.plat); ell(c, -r * .25, -r * .35, r * .5, r * .26, Z.platHi, 0, -.4); circ(c, r * .35, r * .25, r * .14, INK, 0); circ(c, -r * .15, r * .45, r * .09, INK, 0); }
  else if (p.k === 'coral') { circ(c, 0, 0, r, Z.plat); c.save(); c.beginPath(); c.arc(0, 0, r - 2, 0, TAU); c.clip(); c.rotate(s); for (let i = -2; i <= 2; i++) { c.beginPath(); for (let x = -r; x <= r; x += 6) c.lineTo(x, i * r * .42 + sin(x * .3 + i * 2) * 4); pen(c, 0, 4.5, i & 1 ? Z.platHi : '#e0527f'); } c.restore(); circ(c, 0, 0, r, 0); }
  else if (p.k === 'barril') { c.save(); c.rotate(sin(t * 1.2 + s) * .12); c.beginPath(); c.moveTo(-r * .85, -r * .9); c.quadraticCurveTo(0, -r * 1.1, r * .85, -r * .9); c.quadraticCurveTo(r * 1.2, 0, r * .85, r * .9); c.quadraticCurveTo(0, r * 1.1, -r * .85, r * .9); c.quadraticCurveTo(-r * 1.2, 0, -r * .85, -r * .9); pen(c, Z.plat); for (const k of [-.45, .45]) { c.beginPath(); c.moveTo(-r, r * k); c.quadraticCurveTo(0, r * k * 1.25, r, r * k); pen(c, 0, 7); c.lineWidth = 3; c.strokeStyle = MILK; c.stroke(); } c.restore(); }
  else if (p.k === 'nube') { const q = p.cr ? 1 - p.cr : 1; c.globalAlpha = .25 + q * .75; if (p.cr) c.translate(sin(t * 50) * 2 * p.cr, 0); c.scale(.6 + q * .4, .6 + q * .4); c.beginPath(); for (const [x, y, k] of [[-.62, .16, .52], [0, -.22, .78], [.62, .12, .56], [0, .34, .62]]) { c.moveTo((x + k) * r, y * r); c.arc(x * r, y * r, k * r, 0, TAU); } c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#fff'; c.fill(); ell(c, r * .1, r * .5, r * .75, r * .24, '#cfe9f2', 0); c.globalAlpha = 1; }
  else { c.save(); c.rotate(t * .15 + s); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = r * (.92 + h1(i + s) * .16); c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); pen(c, Z.plat); circ(c, -r * .3, -r * .25, r * .26, Z.platHi, 2.5); circ(c, r * .35, r * .3, r * .17, Z.platHi, 2.5); circ(c, r * .3, -r * .4, r * .1, INK, 0); c.restore(); }
}
export function pearl(c, x, y, t, i) { const r = 6 + sin(t * 4 + i) * .6; circ(c, x, y, r, '#fffdf5', 2.6); c.fillStyle = '#ffb6cf'; c.beginPath(); c.arc(x + 1.4, y + 1.6, r * .5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1.8, y - 1.8, 1.7, 0, TAU); c.fill(); }

// ================= ESCENARIO =================
const EDGE = [null, 14, 9, 22, 12, 16];
function edge(c, x0, x1, y, z, t) { // borde superior de una franja (y en pantalla)
  const a = EDGE[z] || 10; c.moveTo(x0, y);
  if (z === 3) { for (let x = x0; x < x1; x += 46) c.arc(x + 23, y, 24, Math.PI, 0); } // nubes
  else for (let x = x0; x <= x1; x += 10) c.lineTo(x, y + sin(x * .035 + z) * a * .6 + sin(x * .012 - z + (z === 2 ? t * 1.5 : 0)) * a);
}
export function backdrop(c, cam, H, x0, x1, t) {
  const top = cam + H, z0 = zoneIx(cam - 40), z1 = zoneIx(top + 40);
  // franjas planas de color, de arriba hacia abajo: cada una tapa lo de más abajo
  c.fillStyle = ZONES[z1].bg[2]; c.fillRect(x0, 0, x1 - x0, H);
  for (let z = z1; z >= z0; z--) for (let b = 2; b >= 0; b--) {
    const yTop = z >= 4 && z === z1 && b === 2 ? 1e9 : z * ZLEN + (b + 1) * ZLEN / 3; if (yTop - ZLEN / 3 > top + 60 || yTop < cam - 60) continue;
    c.fillStyle = ZONES[z].bg[b]; c.beginPath(); const sy = H - (yTop - cam);
    if (sy < -60) { c.rect(x0, 0, x1 - x0, H); } else { edge(c, x0, x1, sy, b === 2 ? z + 1 : 0, t); c.lineTo(x1, H + 9); c.lineTo(x0, H + 9); c.closePath(); }
    c.fill(); if (b === 2 && z === 1 && sy > -60) { c.beginPath(); edge(c, x0, x1, sy, 2, t); pen(c, 0, 7, '#fff'); }
  }
  layer(c, cam, H, x0, x1, t, .35, 260, 0); layer(c, cam, H, x0, x1, t, .6, 330, 1);
}
function layer(c, cam, H, x0, x1, t, f, gap, k) {
  const c0 = cam * f, i0 = floor((c0 - 200) / gap), i1 = Math.ceil((c0 + H + 200) / gap);
  for (let i = i0; i <= i1; i++) {
    const yl = i * gap, sy = H - (yl - c0), z = zoneIx((yl - H / 2) / f), r = h1(i * 3.7 + k * 50), r2 = h1(i * 9.1 + k * 7), wy = cam + H - sy;
    if (zoneIx(wy) !== z) continue; // no mezclar decorados de dos zonas
    const Z = ZONES[z], x = 40 + r * 320, F = Z.far; c.save(); c.translate(x, sy); c.fillStyle = F; c.strokeStyle = F; c.lineCap = 'round'; decor(c, z, r2, k, t, F, r); c.restore();
  }
}
function decor(c, z, r, k, t, F, q) {
  const S = .8 + r * .7; c.scale(S, S);
  if (z === 0) { // chimeneas submarinas y peces linterna
    if (r < .55) { c.beginPath(); c.moveTo(-46, 130); c.quadraticCurveTo(-14, 60, -16, -20); c.lineTo(14, -24); c.quadraticCurveTo(16, 60, 50, 130); c.fill(); isle(c, 130, 78); for (let i = 0; i < 3; i++) { const u = (t * .25 + i / 3 + q) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(sin(u * 6 + i) * 9, -30 - u * 90, 8 + u * 18, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    else { const x = sin(t * .3 + q * 9) * 60; c.translate(x, 0); c.scale(cos(t * .3 + q * 9) > 0 ? 1 : -1, 1); c.beginPath(); c.ellipse(0, 0, 34, 20, 0, 0, TAU); c.moveTo(-28, 0); c.lineTo(-54, -18); c.lineTo(-54, 18); c.fill(); c.lineWidth = 4; c.beginPath(); c.moveTo(14, -16); c.quadraticCurveTo(26, -44, 44, -26); c.stroke(); c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(45, -24, 6, 0, TAU); c.fill(); }
  } else if (z === 1) { // algas y abanicos
    if (r < .5) { c.lineWidth = 15; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(j * 30, 150); c.bezierCurveTo(j * 30 + sin(t + j) * 24, 80, j * 34 - sin(t + j) * 24, 10, j * 38 + sin(t * .9 + j) * 22, -70 + abs(j) * 40); c.stroke(); } isle(c, 152, 74); }
    else { c.lineWidth = 9; for (let j = -4; j <= 4; j++) { c.beginPath(); c.moveTo(0, 90); c.quadraticCurveTo(j * 10, 20, j * 20, -30 + abs(j) * 9); c.stroke(); c.beginPath(); c.arc(j * 20, -32 + abs(j) * 9, 10, 0, TAU); c.fill(); } isle(c, 92, 50); }
  } else if (z === 2) { // veleros, faro, sol
    if (r < .3) { c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill(); c.lineWidth = 8; for (let j = 0; j < 14; j++) { c.rotate(TAU / 14); c.beginPath(); c.moveTo(0, 78); c.lineTo(0, 98); c.stroke(); } }
    else if (r < .65) { c.rotate(sin(t * .8 + q * 9) * .05); c.beginPath(); c.moveTo(-60, 40); c.lineTo(60, 40); c.lineTo(42, 66); c.lineTo(-42, 66); c.fill(); c.beginPath(); c.moveTo(-4, 30); c.lineTo(-4, -70); c.lineTo(-52, 30); c.fill(); c.beginPath(); c.moveTo(6, 30); c.lineTo(6, -50); c.lineTo(44, 30); c.fill(); }
    else { c.beginPath(); c.moveTo(-26, 170); c.lineTo(-14, -30); c.lineTo(14, -30); c.lineTo(26, 170); c.fill(); c.fillRect(-20, -40, 40, 9); c.fillRect(-10, -62, 20, 22); c.beginPath(); c.arc(0, -62, 12, Math.PI, 0); c.fill(); isle(c, 172, 80); }
  } else if (z === 3) { c.translate(sin(t * .12 + q * 9) * 40, 0); for (const [x, y, a] of [[-46, 8, 26], [-14, -12, 36], [28, -4, 30], [56, 10, 20]]) { c.beginPath(); c.arc(x, y, a, 0, TAU); c.fill(); } c.beginPath(); c.roundRect(-72, 8, 148, 27, 13); c.fill(); }
  else if (z === 4) { if (r < .4) { c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill(); c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 76, 17, -.35, 0, TAU); c.stroke(); } else for (let j = 0; j < 7; j++) { const x = (h1(j + q * 99) - .5) * 300, y = (h1(j * 5 + q * 77) - .5) * 220, s = 3 + h1(j * 3 + q) * 7; c.fillStyle = j % 3 ? '#fdf3df' : '#ffd94d'; c.globalAlpha = .55 + sin(t * 2 + j) * .3; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); } }
  else { c.beginPath(); c.ellipse(0, 0, 70, 26, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(60, 60, 28, 11, 0, 0, TAU); c.fill(); }
}
function isle(c, y, r) { c.beginPath(); c.moveTo(-r, y); c.quadraticCurveTo(-r * .5, y - 22, 0, y - 14); c.quadraticCurveTo(r * .6, y - 24, r, y); c.quadraticCurveTo(r * .5, y + 26, 0, y + 38); c.quadraticCurveTo(-r * .6, y + 24, -r, y); c.fill(); }
// Partículas de ambiente: plancton, burbujas, chispas, copos de nube, estrellas
export function ambient(c, cam, H, t) {
  const gap = 58, i0 = floor((cam * .8 - 60) / gap), i1 = Math.ceil((cam * .8 + H + 60) / gap);
  for (let i = i0; i <= i1; i++) {
    const a = h1(i * 1.9), b = h1(i * 4.3), up = (t * (8 + b * 14)) % gap, sy = H - (i * gap + up - cam * .8), z = zoneIx(cam + H - sy), x = 34 + a * 332 + sin(t * .7 + i) * 9;
    if (z === 0) { c.fillStyle = b > .5 ? '#ff9a3c' : '#ff8fb1'; c.globalAlpha = .35 + sin(t * 2 + i) * .3; c.beginPath(); c.arc(x, sy, 1.6 + b * 2.4, 0, TAU); c.fill(); }
    else if (z === 1) { c.globalAlpha = .5; c.lineWidth = 2; c.strokeStyle = '#c8f2ee'; c.beginPath(); c.arc(x, sy, 2.5 + b * 6, 0, TAU); c.stroke(); }
    else if (z === 2) { c.globalAlpha = .7; c.lineWidth = 2.5; c.strokeStyle = '#fff3cf'; const w = 5 + b * 6, f = sin(t * 5 + i) * 2; c.beginPath(); c.moveTo(x - w, sy - f); c.quadraticCurveTo(x - w * .4, sy - 5, x, sy); c.quadraticCurveTo(x + w * .4, sy - 5, x + w, sy - f); c.stroke(); }
    else if (z === 3) { c.globalAlpha = .6; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 14 - b * 14, sy, 28 + b * 28, 3, 2); c.fill(); }
    else { c.globalAlpha = .5 + sin(t * 3 + i * 2) * .4; c.fillStyle = z === 5 ? '#fff' : b > .6 ? '#ffd94d' : '#fdf3df'; const s = 2 + b * 4; c.beginPath(); c.moveTo(x, sy - s); c.lineTo(x + s * .35, sy); c.lineTo(x, sy + s); c.lineTo(x - s * .35, sy); c.fill(); c.beginPath(); c.moveTo(x - s, sy); c.lineTo(x, sy + s * .35); c.lineTo(x + s, sy); c.lineTo(x, sy - s * .35); c.fill(); }
  } c.globalAlpha = 1;
}
const wx = (y, s) => WALL - 2 + sin(y * .031 + s * 2) * 3 + sin(y * .0113 + s) * 3;
export function walls(c, cam, H, x0, x1) {
  const z0 = zoneIx(cam - 10), z1 = zoneIx(cam + H + 10);
  for (let z = z0; z <= z1; z++) {
    const a = z === z0 ? cam - 20 : z * ZLEN, b = z === z1 ? cam + H + 20 : (z + 1) * ZLEN, Z = ZONES[z];
    for (const s of [0, 1]) {
      const X = x => s ? W - x : x, out = s ? x1 + 5 : x0 - 5; c.beginPath(); c.moveTo(out, H - (a - cam));
      for (let y = a; ; y += 18) { const yy = min(y, b); c.lineTo(X(wx(yy, s)), H - (yy - cam)); if (yy >= b) break; } c.lineTo(out, H - (b - cam)); c.closePath(); pen(c, Z.wall, 3);
      for (let i = floor(a / 62); i <= b / 62; i++) { const y = i * 62 + h1(i + s * 9) * 30; if (y < a + 12 || y > b - 12) continue; const sy = H - (y - cam), q = h1(i * 7 + s * 3); c.save(); c.translate(X(8), sy); c.scale(s ? -1 : 1, 1); wallBit(c, z, q, Z); c.restore(); }
    }
  }
}
function wallBit(c, z, q, Z) {
  c.fillStyle = Z.hi; c.strokeStyle = Z.hi;
  if (z === 2) { c.lineWidth = 2.5; c.beginPath(); c.moveTo(-14, 0); c.lineTo(10, 0); c.moveTo(-10, 12 + q * 9); c.lineTo(-2, 12 + q * 9); c.stroke(); circ(c, 0, -8, 2.2, INK, 0); }
  else if (z === 1 && q > .6) { circ(c, 12, 0, 6, q > .8 ? '#ffc83d' : '#ff7fa5', 2.5); circ(c, 12, 0, 2, INK, 0); }
  else if (z === 0 && q > .65) { c.beginPath(); c.moveTo(-8, 8); c.quadraticCurveTo(14, 2, 6, -14); c.quadraticCurveTo(-2, -6, -8, 8); c.fill(); circ(c, 9, 4, 3, Z.acc, 2); }
  else if (z === 4) { c.lineWidth = 3; c.beginPath(); c.moveTo(-12, -14); c.lineTo(8, 4); c.lineTo(-12, 20); c.stroke(); if (q > .7) circ(c, 9, 4, 3.4, '#ffd94d', 2); }
  else { c.beginPath(); c.ellipse(-1 + q * 5, 0, 5 + q * 4, 9 + q * 6, .3, 0, TAU); c.fill(); }
}
export function moon(c, x, y, r, t) {
  c.fillStyle = 'rgba(255,240,190,.16)'; c.beginPath(); c.arc(x, y, r * 1.13, 0, TAU); c.fill(); circ(c, x, y, r, '#ffe9a8', 4);
  c.save(); c.beginPath(); c.arc(x, y, r - 2, 0, TAU); c.clip(); c.fillStyle = '#f6d784'; c.beginPath(); c.arc(x + r * .5, y + r * .25, r * 1.05, 0, TAU); c.arc(x - r * .12, y - r * .1, r * 1.05, 0, TAU, true); c.fill('evenodd');
  for (const [a, b, q] of [[-.42, -.36, .17], [.32, -.5, .1], [.5, .1, .15], [-.2, .42, .2], [-.62, .18, .08], [.16, -.06, .07], [.1, .72, .1], [-.05, -.75, .12]]) { c.beginPath(); c.ellipse(x + a * r, y + b * r, q * r, q * r * .82, 0, 0, TAU); c.fillStyle = '#f0c765'; c.fill(); c.beginPath(); c.ellipse(x + a * r + q * r * .1, y + b * r + q * r * .14, q * r * .82, q * r * .62, 0, 0, TAU); c.fillStyle = '#ffdf94'; c.fill(); }
  c.restore();
}
