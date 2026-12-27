// Generador del mundo: tramos armados a mano, elegidos y variados con una semilla.
import { W, WALL, ZLEN, MOON, zoneIx } from './data.js';

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const L = WALL + 8, R = W - WALL - 8;

export class World {
  constructor(seed) {
    this.r = rng(seed); this.ents = []; this.plats = []; this.pearls = []; this.genY = 420; this.last = -1; this.n = 0; this.cafeAt = 1500 + this.r() * 1200; this.endless = false; this.lataZ = 0;
    this.plats.push({ x: 200, y: -34, r: 36, k: 'base', s: 0 });
    // Primer tramo fijo: enseña a jugar sin explicar nada.
    for (let i = 0; i < 6; i++) this.pearls.push({ x: 200 + i * 22, y: 70 + i * 36 });
    this.ents.push(this.soft(200, 330));
    for (let i = 0; i < 4; i++) this.pearls.push({ x: 200, y: 372 + i * 26 });
  }
  rnd(a, b) { return a + (b - a) * this.r(); }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }

  // ---- piezas ----
  soft(x, y) {
    const z = zoneIx(y), t = [['medusa'], ['medusa', 'medusa', 'globo'], ['gaviota', 'boya'], ['gaviota', 'aero', 'aero'], ['ovni', 'burbuja'], ['ovni', 'medusa', 'burbuja']][z];
    const k = this.pick(t);
    if (k === 'globo') return { k, x, y, r: 15, ph: this.r() * 3, s: this.r() * 9 };
    return { k, x, y, bx: x, by: y, r: k === 'aero' ? 21 : 17, soft: 1, ph: this.r() * 6.28, s: this.r() * 9, amp: k === 'gaviota' ? 40 : 8 };
  }
  spike(x, y, o = {}) {
    const z = zoneIx(y), k = ['erizo', 'erizo', 'erizo', 'dron', 'mina', 'mina'][z];
    return { k, x, y, bx: x, by: y, r: o.r || 15, bad: 1, brk: 1, ph: o.ph ?? this.r() * 6.28, w: o.w || 0, ax: o.ax || 0, ay: o.ay || 0, s: this.r() * 9 };
  }
  wallSpike(side, y0, h) { return { k: 'pincho', side, y: y0 + h / 2, y0, y1: y0 + h, x: side ? W - WALL : WALL, bad: 1, r: h / 2 }; }
  plat(x, y, r, o = {}) { const z = zoneIx(y); return { x, y, r, bx: x, k: o.k || ['roca', 'coral', 'barril', 'nube', 'aster', 'aster'][z], ax: o.ax || 0, w: o.w || 0, ph: this.r() * 6, s: this.r() * 9 }; }
  line(x0, y0, x1, y1, n, bow = 0) {
    for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, b = Math.sin(t * Math.PI) * bow; this.pearls.push({ x: x0 + (x1 - x0) * t + b, y: y0 + (y1 - y0) * t }); }
  }
  ring(x, y, r, n) { for (let i = 0; i < n; i++) this.pearls.push({ x: x + Math.cos(i / n * 6.283) * r, y: y + Math.sin(i / n * 6.283) * r }); }

  // ---- generación ----
  fill(topY) {
    while (this.genY < topY) {
      const y = this.genY, z = zoneIx(y), zEnd = (z + 1) * ZLEN;
      if (!this.endless && y > MOON - 500) { this.genY = 1e9; break; }
      // Una lata asegurada al empezar cada zona nueva.
      if (z > this.lataZ) { this.lataZ = z; this.ents.push({ k: 'lata', x: 200, y: z * ZLEN + 330, r: 20, item: 1, s: 1 }); this.ring(200, z * ZLEN + 330, 46, 8); this.genY = z * ZLEN + 520; continue; }
      const d = Math.min(1, (y - z * ZLEN) / ZLEN * .22 + z * .19 + (this.endless ? .25 : 0)); // dificultad 0..1
      const T = this.templates(z, d); let i, g = 0;
      do i = Math.floor(this.r() * T.length); while (i === this.last && g++ < 5);
      this.last = i; const h = T[i].call(this, y, d, z);
      // Extras: a más dificultad, menos lugares cómodos donde quedarse.
      if (this.r() < d * 1.1) this.ents.push(this.wallSpike(this.r() < .5 ? 0 : 1, y + this.rnd(40, h - 100), 60 + d * 60));
      if (d > .3 && this.r() < d * .7) this.ents.push(this.spike(this.rnd(110, 290), y + h + 20, { ax: this.r() < d ? 60 : 0, w: 1.2 + d * .8 }));
      this.genY += h + this.rnd(30, 80); this.n++;
      if (this.genY > this.cafeAt) { this.cafeAt = this.genY + 4200 + this.r() * 3000; this.ents.push({ k: 'cafe', x: this.rnd(100, 300), y: this.genY, r: 18, item: 1, s: 2 }); this.genY += 110; }
      else if (this.n % 9 === 0) { this.ents.push({ k: 'corazon', x: this.rnd(90, 310), y: this.genY, r: 16, item: 1, s: 2 }); this.genY += 90; }
      if (this.genY > zEnd - 160 && y < zEnd) this.genY = Math.max(this.genY, zEnd);
    }
  }
  templates(z, d) {
    const t = [this.tArco, this.tArco, this.tZigzag, this.tEscalera, this.tColumna, this.tRespiro];
    if (d > .12) t.push(this.tPatrulla, this.tEscalera);
    if (d > .3) t.push(this.tPasillo, this.tZigzag);
    t.push(...[[], [this.tMorena, this.tMorena], [this.tAnzuelos, this.tAnzuelos, this.tBarriles], [this.tTormenta, this.tTormenta], [this.tSatelite, this.tMeteoros, this.tMeteoros], [this.tMorena, this.tAnzuelos, this.tTormenta, this.tSatelite, this.tMeteoros]][z]);
    if (z === 0 && d > .25) t.push(this.tMorena);
    return t;
  }
  tArco(y, d) {
    const f = this.r() < .5, X = x => f ? W - x : x;
    this.plats.push(this.plat(X(110), y + 110, this.rnd(24, 32)));
    this.line(X(130), y + 190, X(330), y + 380, 7, f ? 26 : -26);
    this.ents.push(this.soft(X(this.rnd(190, 250)), y + 330));
    if (d > .08) this.ents.push(this.spike(X(this.rnd(265, 310)), y + 175));
    if (d > .45) this.ents.push(this.wallSpike(f ? 1 : 0, y + 300, 90));
    return 440;
  }
  tZigzag(y, d) {
    const n = 3 + (d > .5 ? 1 : 0), f = this.r() < .5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const s = (i + f) % 2, yy = y + 70 + i * 165;
      this.ents.push(this.spike(s ? 145 : 255, yy, { ax: d > .35 ? 26 : 0, w: 1.4 }));
      this.line(s ? 300 : 100, yy - 45, s ? 300 : 100, yy + 45, 4);
      if (d > .25) this.ents.push(this.wallSpike(s ? 0 : 1, yy - 40, 80));
    }
    this.ents.push(this.soft(200, y + 70 + (n - .5) * 165 - 5));
    return 80 + n * 165;
  }
  tEscalera(y, d) { // cadena de rebotes: donde se arman las rachas
    const n = 4 + Math.floor(d * 3); let x = this.rnd(120, 280), dir = this.r() < .5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      this.ents.push(this.soft(x, y + 80 + i * 118));
      const nx = Math.max(85, Math.min(315, x + dir * this.rnd(50, 100)));
      if (i < n - 1) this.line(x + (nx - x) * .35, y + 80 + i * 118 + 42, x + (nx - x) * .7, y + 80 + i * 118 + 82, 2);
      x = nx; dir = -dir;
    }
    if (d > .4) for (const s of [0, 1]) this.ents.push(this.wallSpike(s, y + 110 + this.r() * 80, 70 + d * 70));
    return 80 + n * 118;
  }
  tColumna(y, d) {
    const r = this.rnd(30, 38); this.plats.push(this.plat(200, y + 190, r)); this.ring(200, y + 190, r + 34, 9);
    const n = d > .55 ? 2 : 1, ph = this.r() * 6;
    if (d > .1) for (let i = 0; i < n; i++) this.ents.push(this.spike(200, y + 190, { ax: r + 72, ay: r + 72, w: 1.1 + d * .5, ph: ph + i * Math.PI, r: 13 }));
    this.ents.push(this.soft(this.pick([90, 310]), y + 360));
    return 420;
  }
  tRespiro(y) {
    const x = this.rnd(130, 270);
    if (this.r() < .5) { this.ring(x, y + 160, 60, 12); this.ents.push(this.soft(x, y + 160)); }
    else for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) this.pearls.push({ x: x + (j - i / 2) * 30, y: y + 230 - i * 28 });
    return 280;
  }
  tPatrulla(y, d) {
    const n = 2 + (d > .5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      this.ents.push(this.spike(200, y + 90 + i * 190, { ax: 115, w: (.9 + d * .7) * (i % 2 ? -1 : 1), ph: this.r() * 6 }));
      if (i < n - 1) this.plats.push(this.plat(this.rnd(130, 270), y + 185 + i * 190, 25));
      this.line(80, y + 60 + i * 190, 80, y + 120 + i * 190, 3); this.line(320, y + 60 + i * 190, 320, y + 120 + i * 190, 3);
    }
    return 60 + n * 190;
  }
  tPasillo(y, d) {
    const c = this.rnd(150, 250), g = 78 - d * 12;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = c + s * (g + (i % 2) * 14); if (x > L + 8 && x < R - 8) this.ents.push(this.spike(x, y + 90 + i * 85, { r: 14 })); }
    this.line(c, y + 60, c, y + 380, 9); this.ents.push(this.soft(c, y + 440));
    return 480;
  }
  tMorena(y, d) {
    const f = this.r() < .5 ? 0 : 1, n = 2 + (d > .5 ? 1 : 0);
    for (let i = 0; i < n; i++) { const s = (i + f) % 2; this.ents.push({ k: 'morena', side: s, x: s ? W - WALL : WALL, y: y + 110 + i * 170, r: 17, st: 0, t: 0, len: 0, s: this.r() * 9 }); this.line(s ? 250 : 150, y + 110 + i * 170, s ? 330 : 70, y + 110 + i * 170, 4); }
    this.ents.push(this.soft(200, y + 60 + n * 170));
    return 90 + n * 170;
  }
  tAnzuelos(y, d) {
    const n = 2 + (d > .45 ? 1 : 0);
    for (let i = 0; i < n; i++) this.ents.push({ k: 'anzuelo', px: n === 2 ? 130 + i * 140 : 90 + i * 110, len: 170, x: 0, y: y + 130 + (i % 2) * 110, py: y + 300 + (i % 2) * 110, r: 15, bad: 1, brk: 1, w: 1.5 + d * .5, ph: this.r() * 6, amp: .62 });
    this.line(200, y + 60, 200, y + 340, 7); this.ents.push(this.soft(this.rnd(120, 280), y + 400));
    return 450;
  }
  tBarriles(y, d) {
    for (let i = 0; i < 3; i++) { this.plats.push(this.plat(200, y + 90 + i * 150, 24, { ax: 90, w: (.7 + d * .5) * (i % 2 ? 1 : -1) })); this.ents.push(this.spike(i % 2 ? 70 : 330, y + 165 + i * 150)); }
    this.line(200, y + 130, 200, y + 400, 6);
    return 520;
  }
  tTormenta(y, d) {
    const n = d > .6 ? 3 : 2;
    for (let i = 0; i < n; i++) this.ents.push({ k: 'rayo', x: n === 3 ? 95 + i * 105 : 125 + i * 150, y: y + 330, r: 30, h: 250, ph: i * (2.6 / n), t: 0, s: this.r() * 9 });
    this.plats.push(this.plat(200, y + 60, 32)); this.line(this.pick([80, 200, 320]), y + 110, this.pick([80, 200, 320]), y + 290, 6);
    this.ents.push(this.soft(200, y + 410));
    return 460;
  }
  tSatelite(y, d) {
    this.ents.push({ k: 'satelite', x: 200, y: y + 200, r: 18, bad: 1, len: 66 + d * 14, w: (1 + d * .5) * (this.r() < .5 ? 1 : -1), a: this.r() * 6 });
    this.ring(200, y + 200, 110, 10); this.plats.push(this.plat(this.pick([90, 310]), y + 40, 26));
    this.ents.push(this.soft(this.pick([110, 290]), y + 370));
    return 430;
  }
  tMeteoros(y, d) {
    const n = 3 + (d > .8 ? 1 : 0);
    for (let i = 0; i < n; i++) { const s = this.r() < .5 ? -1 : 1; this.ents.push({ k: 'meteoro', x: this.rnd(90, 310), y: y + 120 + i * 130, r: 15, bad: 1, brk: 1, st: 0, t: 0, dir: s, s: this.r() * 9 }); }
    this.plats.push(this.plat(this.rnd(130, 270), y + 170, 28), this.plat(this.rnd(130, 270), y + 400, 28));
    this.line(120, y + 260, 280, y + 330, 6, 0); this.ents.push(this.soft(200, y + 500));
    return 550;
  }
  prune(y) {
    this.ents = this.ents.filter(e => !e.dead && e.y > y - 160); this.plats = this.plats.filter(e => !e.dead && e.y > y - 160); this.pearls = this.pearls.filter(e => !e.dead && e.y > y - 40);
  }
}

// Movimiento de cada bicho. Devuelve nada; muta posición y estado. p = jugador
export function stepEnt(e, dt, t, p, cue) {
  switch (e.k) {
    case 'medusa': case 'boya': case 'burbuja': case 'ovni': case 'aero':
      e.x = e.bx + Math.sin(t * .9 + e.ph) * e.amp; e.y = e.by + Math.sin(t * 1.6 + e.ph) * 6; break;
    case 'gaviota': e.x = Math.max(60, Math.min(340, e.bx + Math.sin(t * 1.1 + e.ph) * e.amp)); e.y = e.by + Math.sin(t * 2.2 + e.ph) * 5; e.f = Math.cos(t * 1.1 + e.ph) > 0 ? 1 : -1; break;
    case 'erizo': case 'dron': case 'mina':
      if (e.w) { e.x = e.bx + Math.cos(t * e.w + e.ph) * e.ax; e.y = e.by + Math.sin(t * e.w + e.ph) * e.ay; } break;
    case 'globo': { // chico = rebota; inflado = pincha
      const c = (t + e.ph) % 3.4; e.q = c < 1.7 ? 0 : c < 2.1 ? (c - 1.7) / .4 : c < 3.1 ? 1 : 1 - (c - 3.1) / .3; e.shk = c > 1.2 && c < 1.7;
      e.bad = e.q > .45 ? 1 : 0; e.soft = e.bad ? 0 : 1; e.brk = 1; e.r = 15 + e.q * 13; break;
    }
    case 'morena': {
      e.t += dt; const near = Math.abs(p.y - e.y) < 95 && !p.dead;
      if (e.st === 0 && near && e.t > .4) { e.st = 1; e.t = 0; cue('warn'); }
      else if (e.st === 1) { e.len = 16 + Math.sin(e.t * 40) * 3; if (e.t > .6) { e.st = 2; e.t = 0; } }
      else if (e.st === 2) { e.len = 16 + Math.min(1, e.t / .14) * 175; if (e.t > .42) { e.st = 3; e.t = 0; } }
      else if (e.st === 3) { e.len = Math.max(0, 191 * (1 - e.t / .5)); if (e.t > .5) { e.st = 0; e.t = -1.1; e.len = 0; } }
      e.bad = e.st === 2 || (e.st === 3 && e.t < .15) ? 1 : 0; break;
    }
    case 'anzuelo': { const a = Math.sin(t * e.w + e.ph) * e.amp; e.a = a; e.x = e.px + Math.sin(a) * e.len; e.y = e.py - Math.cos(a) * e.len; break; }
    case 'rayo': { const c = (t + e.ph) % 2.6; e.chg = c > 1.2 && c < 2 ? (c - 1.2) / .8 : 0; const on = c >= 2 && c < 2.35; if (on && !e.bad && Math.abs(p.y - e.y) < 420) cue('zap'); e.bad = on ? 1 : 0; break; }
    case 'satelite': e.a += e.w * dt; break;
    case 'meteoro':
      if (e.st === 0 && p.y > e.y - 330) { e.st = 1; e.t = 0; e.ty = e.y; e.y0 = e.y + 420; e.x0 = e.x - e.dir * -210; e.y = e.y0; cue('warn'); }
      if (e.st === 1) { e.t += dt; if (e.t > .75) { e.st = 2; } }
      if (e.st === 2) { e.x += e.dir * -250 * dt; e.y -= 500 * dt; if (e.x < 10 || e.x > 390) e.dead = 1; } break;
  }
}
// Distancia de choque (negativa = se tocan)
export function hitDist(e, x, y) {
  switch (e.k) {
    case 'pincho': { const cy = Math.max(e.y0, Math.min(e.y1, y)); return Math.hypot(x - e.x, y - cy) - 10; }
    case 'morena': { const x1 = e.side ? e.x - e.len : e.x + e.len, a = Math.min(e.x, x1), b = Math.max(e.x, x1), cx = Math.max(a, Math.min(b, x)); return Math.hypot(x - cx, y - e.y) - 13; }
    case 'rayo': { const cy = Math.max(e.y - e.h, Math.min(e.y, y)); return Math.hypot(x - e.x, y - cy) - 9; }
    case 'satelite': { const c = Math.cos(e.a), s = Math.sin(e.a), u = Math.max(-e.len, Math.min(e.len, (x - e.x) * c + (y - e.y) * s)); return Math.hypot(x - e.x - c * u, y - e.y - s * u) - 11; }
    case 'meteoro': if (e.st !== 2) return 999;
    default: return Math.hypot(x - e.x, y - e.y) - e.r;
  }
}
