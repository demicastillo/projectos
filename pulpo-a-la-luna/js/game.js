// Motor: física, reglas, cámara y dibujo de cada cuadro. La interfaz (ui.js) se engancha en `hooks`.
import { INK, MILK, W, WALL, ZLEN, MOON, ZONES, zoneAt, zoneIx, setCap, MUTS, COMBO, SKINS } from './data.js';
import { World, rng, stepEnt, hitDist } from './world.js';
import * as A from './art.js';
import { sfx, buzz, mood, music } from './audio.js';
import { save } from './save.js';

const cv = document.getElementById('c'), c = cv.getContext('2d', { alpha: false });
const { sin, cos, min, max, hypot, abs, exp, atan2, floor, random } = Math;
const TAU = 6.283185, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hooks = { hud() { }, mut() { }, over() { }, zone() { }, say() { }, hint() { }, moon() { }, pop() { } };

export const G = { st: 'menu', t: 0, real: 0, menuT: 1, ts: 1, cam: 0, shake: 0, stop: 0, daily: false };
let S = 1, H = 800, X0 = 0, X1 = W, dpr = 1, ox = 0;
export let P, R, M, run, world;
let parts = [], stains = [], trail = [], texts = [], aim = null, zoneNow = 0, wipe = null;

export function resize() {
  const w = innerWidth, h = innerHeight, sw = min(w, h * .66); dpr = min(devicePixelRatio || 1, G.low ? 1.35 : 2);
  S = sw / W; H = h / S; ox = (w - sw) / 2; X0 = -ox / S; X1 = W + ox / S;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); document.documentElement.style.setProperty('--sw', sw + 'px');
}
addEventListener('resize', () => { const y = G.cam + H * .5; resize(); G.cam = y - H * .5; });

const lvl = id => M[id] || 0;
export function maxInk() { return 2 + lvl('tinta'); }
export function maxHp() { return 3 + lvl('corazon'); }
export const need = () => 14 + run.lvl * 8;

export function reset(seed, daily = false) {
  setCap(4); world = new World(seed); G.daily = daily; G.seed = seed; G.rm = rng(seed ^ 0x5bd1e995); M = {};
  P = { x: 200, y: 17, vx: 0, vy: 0, r: 16, st: 'stick', on: world.plats[0], ang: Math.PI / 2, side: -1, cd: 0, ink: 2, hp: 3, inv: 0, rot: 0, sx: 1, sy: 1, look: [0, 1], rocket: 0, camu: 0, pico: 0, moodT: 0, mood: 'ok', stickT: 0, blink: 2, arms: [], spare: 0 };
  for (let i = 0; i < 8; i++) P.arms.push(Array.from({ length: 6 }, (_, j) => ({ x: P.x + (i - 3.5) * 5, y: P.y - 12 - j * 6, px: P.x, py: P.y - 10 - j * 6 })));
  for (const a of P.arms) for (const q of a) { q.px = q.x; q.py = q.y; }
  R = { y: -560, v: 0, chomp: 0, ry: 30, sate: 0, blink: 3, go: false };
  run = { h: 0, perl: 0, bar: 0, lvl: 0, combo: 0, cmax: 0, pops: 0, mut: 0, cafe: 0, bite: 0, zone: 0, clean: 0, cleanMax: 0, moon: 0, regen: 0, cause: 'ramon', t: 0, launches: 0, daily: daily ? 1 : 0, picks: [] };
  parts = []; stains = []; trail = []; texts = []; aim = null; zoneNow = 0; G.ts = 1; G.cam = -H * .5; G.stop = 0; G.dieT = 0; G.pend = 0;
  world.fill(H * 1.6);
}
export function start() { G.st = 'play'; R.chomp = .5; sfx.chomp(); G.hintA = save.d.runs < 2; G.hintB = save.d.runs < 2; hooks.hud(true); if (G.hintA) hooks.hint('Arrastrá hacia abajo y soltá'); }
export function transition(fn) { // telón de tinta
  if (wipe) return; wipe = { t: 0, fn, done: false };
}

// ---------- entrada ----------
cv.addEventListener('pointerdown', e => { if (G.st !== 'play' || aim) return; try { cv.setPointerCapture(e.pointerId); } catch { } aim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: 0, p: 0, dx: 0, dy: 1 }; });
cv.addEventListener('pointermove', e => { if (aim && e.pointerId === aim.id) { aim.x = e.clientX; aim.y = e.clientY; calcAim(); } });
cv.addEventListener('pointerup', e => { if (aim && e.pointerId === aim.id) { aim.x = e.clientX; aim.y = e.clientY; calcAim(); release(); } });
cv.addEventListener('pointercancel', () => { aim = null; });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
function calcAim() { const dx = (aim.x - aim.x0) / S, dy = (aim.y - aim.y0) / S, l = hypot(dx, dy); aim.p = clamp((l - 12) / 95, 0, 1); if (l > 1) { aim.dx = -dx / l; aim.dy = dy / l; } if (save.d.opts.inv) { aim.dx = dx / l || 0; aim.dy = -dy / l || 0; } }
function release() { const a = aim; aim = null; if (G.st === 'play' && a.p > 0) launch(a.dx, a.dy, a.p); }
export const canLaunch = () => !P.dead && P.rocket <= 0 && (P.st === 'stick' || P.ink > 0);
function speed(p) { return 790 * (1 + .12 * lvl('sifon')) * (P.st === 'stick' && lvl('ventosa') ? 1.15 : 1) * (.38 + .62 * p); }
function launchVel(dx, dy, p) {
  let v = speed(p), vx = dx * v, vy = dy * v;
  if (P.st === 'stick') {
    if (P.on) { const nx = cos(P.ang), ny = sin(P.ang), d = vx * nx + vy * ny; if (d < 60) { vx += nx * (60 - d); vy += ny * (60 - d); } }
    else { const n = P.side ? -1 : 1; if (vx * n < 0) vx = 0; }
  }
  return [vx, vy];
}
export function launch(dx, dy, p) {
  if (!canLaunch()) { if (P.rocket <= 0) { sfx.no(); P.dry = .4; } return; }
  const [vx, vy] = launchVel(dx, dy, p), air = P.st === 'fly'; if (air) P.ink--;
  P.vx = vx; P.vy = vy; P.st = 'fly'; P.last = P.on; P.on = null; P.cd = .16; P.sx = .72; P.sy = 1.35;
  if (lvl('camu')) P.camu = .3 * lvl('camu'); if (lvl('pico') && p > .92) P.pico = .35 * lvl('pico');
  run.launches++; R.go = true; sfx.jet(p); buzz(8);
  for (let i = 0; i < 9 + p * 6; i++) puff(P.x - dx * 12, P.y - dy * 12, -dx * (90 + random() * 220) + (random() - .5) * 150, -dy * (90 + random() * 220) + (random() - .5) * 150, 5 + random() * 8, .45 + random() * .35, INK);
  if (G.hintA) { G.hintA = false; hooks.hint(''); }
}

// ---------- efectos ----------
function puff(x, y, vx, vy, r, life, col, g = 0) { if (parts.length < 170) parts.push({ x, y, vx, vy, r, l: life, L: life, col, g }); }
function burst(x, y, n, cols, v = 260) { for (let i = 0; i < n; i++) { const a = random() * TAU, q = v * (.3 + random() * .7); puff(x, y, cos(a) * q, sin(a) * q, 3 + random() * 5, .35 + random() * .4, cols[i % cols.length], -300); } }
function text(x, y, s, col = '#fff', z = 1) { texts.push({ x: clamp(x, 90, 310), y, s, col, z, t: 0 }); if (texts.length > 8) texts.shift(); }
function stain(x, y) { const b = []; for (let i = 0; i < 6; i++) { const a = random() * TAU, d = 5 + random() * 14; b.push([cos(a) * d, sin(a) * d, 2 + random() * 5]); } stains.push({ x, y, b }); if (stains.length > 26) stains.shift(); }
const shake = v => { if (!calm) G.shake = max(G.shake, v); };
const cue = k => k === 'warn' ? sfx.warn() : sfx.zap();

// ---------- reglas ----------
function pearls(n, x, y) { run.perl += n; run.bar += n; run.regen += n; if (lvl('regen') && run.regen >= 40) { run.regen -= 40; heal(1); } if (run.bar >= need()) G.pend = 1; hooks.hud(); }
function heal(n) { const b = P.hp; P.hp = min(maxHp(), P.hp + n); if (P.hp > b) { sfx.heal(); text(P.x, P.y + 40, '+1 corazón', '#ffb0c0'); burst(P.x, P.y, 8, ['#ff5f7e', '#fff']); } hooks.hud(); }
function kill(e, x = e.x, y = e.y) { e.dead = 1; sfx.smash(); burst(x, y, 12, [INK, '#ff5142', MILK]); }
function comboUp(e) {
  run.combo++; run.cmax = max(run.cmax, run.combo); run.pops++; sfx.pop(run.combo); buzz(12);
  pearls(min(6, 1 + floor(run.combo / 2)), e.x, e.y);
  const w = COMBO[run.combo]; if (w) { hooks.pop(w, run.combo); shake(5); buzz([10, 30, 20]); } else if (run.combo > 1) text(e.x, e.y + 26, 'x' + run.combo, '#ffd94d', 1 + min(.6, run.combo * .06));
  if (lvl('racha') && run.combo % 4 === 0) { let n = 1 + lvl('racha'); sfx.zap(); for (const h of world.ents) if (n > 0 && h.brk && !h.dead && abs(h.y - P.y) < 330) { n--; G.bolt = { t: .22, a: [P.x, P.y], b: [h.x, h.y], more: [...(G.bolt?.more || []), [h.x, h.y]] }; kill(h); } }
}
function land(on, ang, side) {
  P.st = 'stick'; P.on = on; P.ang = ang; P.side = side; P.vx = P.vy = 0; P.ink = maxInk(); P.stickT = 0; P.sx = 1.3; P.sy = .72; P.camu = 0; P.pico = 0;
  sfx.land(); buzz(6); stain(side ? W - WALL + 2 : WALL - 2, P.y); if (on) stains.pop();
  if (run.combo >= 3) { const n = run.combo; pearls(n); text(P.x, P.y + 44, `Racha x${n}: +${n}`, '#ffd94d', 1.1); } run.combo = 0;
  for (let i = 0; i < 5; i++) puff(P.x, P.y, (random() - .5) * 200, (random() - .5) * 200, 3 + random() * 3, .3, '#fff');
}
function hurt(e, cause, vx, vy) {
  if (P.inv > 0 || P.dead || P.camu > 0 || P.rocket > 0) return false;
  P.hp--; P.inv = 1.5; P.mood = 'ouch'; P.moodT = .7; run.cause = cause; run.cleanMax = max(run.cleanMax, run.clean); run.clean = 0; run.cl0 = run.h; run.combo = 0;
  G.stop = .09; shake(13); sfx.hurt(); buzz([30, 40, 60]); G.flash = .16; burst(P.x, P.y, 10, ['#ff5142', INK]);
  P.st = 'fly'; P.last = P.on; P.on = null; P.cd = .2; P.vx = vx; P.vy = vy; P.ink = max(P.ink, 1);
  if (lvl('nube')) { for (const h of world.ents) if (h.brk && abs(h.y - P.y) < H * .7) kill(h); for (let i = 0; i < 26; i++) puff(P.x, P.y, (random() - .5) * 900, (random() - .5) * 900, 14 + random() * 22, .9, INK); }
  if (P.hp <= 0) { P.dead = 1; aim = null; G.dieT = 0; P.vy = max(vy, 420); hooks.hud(); }
  hooks.hud(); return true;
}
export function pickMut(id) {
  if (id) { M[id] = lvl(id) + 1; run.picks.push(id); if (id === 'corazon') heal(1); if (id === 'brazo') P.spare++; if (id === 'tinta') P.ink = maxInk(); }
  run.mut++; G.st = 'play'; G.ts = .05; aim = null; P.inv = max(P.inv, .8); hooks.hud();
}
export function rollMuts() {
  const n = lvl('cerebro') ? 4 : 3, pool = MUTS.filter(m => lvl(m.id) < m.max), out = [];
  while (out.length < n && pool.length) { const i = floor(G.rm() * pool.length); out.push(pool.splice(i, 1)[0]); } return out;
}
export const mutLvl = lvl;
function openMut(free) { if (!free) { run.bar -= need(); run.lvl++; } G.st = 'mut'; aim = null; sfx.lata(); hooks.mut(rollMuts()); hooks.hud(); }
export function goBeyond() { // después de la Luna: modo infinito
  const y = MOON + 60; setCap(5); world.endless = true; world.ents = []; world.plats = [{ x: 200, y: y, r: 34, k: 'aster', s: 1, bx: 200, ax: 0, ph: 0 }]; world.pearls = []; world.genY = y + 260; world.lataZ = 5;
  Object.assign(P, { x: 200, y: y + 50, vx: 0, vy: 0, st: 'stick', on: world.plats[0], ang: Math.PI / 2, inv: 1.5 }); P.hp = min(maxHp(), P.hp + 1); for (const a of P.arms) for (const q of a) { q.x = q.px = P.x; q.y = q.py = P.y; }
  R.y = y - 640; R.go = false; G.cam = P.y - H * .42; zoneNow = 5; hooks.zone(ZONES[5]); G.st = 'play'; hooks.hud(true);
}

// ---------- paso de simulación ----------
export function step(dt) {
  G.t += dt; run.t += dt; const t = G.t, Z = zoneAt(P.y);
  P.inv = max(0, P.inv - dt); P.cd = max(0, P.cd - dt); P.camu = max(0, P.camu - dt); P.pico = max(0, P.pico - dt); P.stickT += dt;
  for (const p of world.plats) { if (p.ax) p.x = p.bx + cos(t * p.w + p.ph) * p.ax; if (p.cr !== undefined) { p.cr += dt / 1.15; if (p.cr >= 1) { p.dead = 1; burst(p.x, p.y, 10, ['#fff', '#cfe9f2']); if (P.on === p) { P.st = 'fly'; P.on = null; P.last = null; P.vy = 0; } } } }
  if (P.dead) return dying(dt);
  if (P.rocket > 0) {
    P.rocket -= dt; P.st = 'fly'; P.on = null; P.vy = 900; const tx = aim ? clamp(200 + (aim.x - aim.x0) / S * 1.6, 50, 350) : 200; P.vx = clamp((tx - P.x) * 6, -500, 500); P.x += P.vx * dt; P.y += P.vy * dt; P.ink = maxInk();
    puff(P.x + (random() - .5) * 10, P.y - 16, (random() - .5) * 90, -260, 6 + random() * 7, .5, random() < .5 ? '#6b3417' : '#fff'); if (P.rocket <= 0) { P.vy = 620; P.inv = .9; aim = null; }
  } else if (P.st === 'fly') {
    P.vy = max(-720, P.vy - Z.g * dt); if (Z.drag) { const k = exp(-Z.drag * dt); P.vx *= k; P.vy *= k; }
    P.x += P.vx * dt; P.y += P.vy * dt;
    const l = WALL + P.r - 3, r = W - l;
    if (P.x <= l) { P.x = l; if (P.cd <= 0 && (P.vx < -5 || P.vy < 120)) land(null, 0, 0); else if (P.vx < 0) P.vx = 0; }
    else if (P.x >= r) { P.x = r; if (P.cd <= 0 && (P.vx > 5 || P.vy < 120)) land(null, 0, 1); else if (P.vx > 0) P.vx = 0; }
    if (P.st === 'fly') for (const p of world.plats) { if (p.dead || (p === P.last && P.cd > 0)) continue; const dx = P.x - p.x, dy = P.y - p.y, d = p.r + P.r - 4; if (dx * dx + dy * dy < d * d) { const a = atan2(dy, dx); land(p, a, 0); if (p.k === 'nube' && p.cr === undefined) p.cr = 0; break; } }
  }
  if (P.st === 'stick') {
    if (P.on) { P.x = P.on.x + cos(P.ang) * (P.on.r + P.r - 3); P.y = P.on.y + sin(P.ang) * (P.on.r + P.r - 3); }
    else { P.x = P.side ? W - WALL - P.r + 3 : WALL + P.r - 3; if (P.stickT > .6 && !lvl('ventosa')) P.y -= 34 * dt; }
  }
  // bichos
  for (const e of world.ents) {
    if (e.dead || e.y > P.y + 1100) continue; stepEnt(e, dt, t, P, cue); if (abs(e.y - P.y) > 340 || e.dead) continue;
    if (e.cd > 0) { e.cd -= dt; continue; }
    const d = hitDist(e, P.x, P.y);
    if (e.item) { if (d < P.r + 8) takeItem(e); continue; }
    if (e.soft && d < P.r + 5 && (P.st === 'fly')) {
      if (P.rocket > 0) { e.dead = 1; burst(e.x, e.y, 8, ['#fff', '#ffc2dc']); pearls(1); continue; }
      P.vy = 600 * (1 + .1 * lvl('rebote')) * (Z.g < 800 ? .82 : 1); P.vx = P.vx * .55 + clamp((P.x - e.x) * 5, -90, 90); P.ink = min(maxInk(), P.ink + 1); P.sx = 1.3; P.sy = .7; P.mood = 'joy'; P.moodT = .45; G.stop = .035;
      if (e.k === 'boya' || e.k === 'aero' || e.k === 'ovni') { e.cd = .5; e.hit = (e.hit || 0) + 1; if (e.hit > 1) e.dead = 1; } else e.dead = 1;
      burst(e.x, e.y, 12, e.k === 'burbuja' ? ['#fff'] : e.k === 'gaviota' ? ['#fff', '#dfe9ee'] : ['#ffc2dc', '#fff', '#ff8fb1']); comboUp(e); if (G.hintB) { G.hintB = false; hooks.hint('Lo redondo te rebota. Lo negro pincha', 3.2); }
    } else if (e.bad && d < P.r - 3) {
      if (P.rocket > 0 || P.pico > 0) { if (e.brk) { kill(e); pearls(2); G.stop = .04; shake(6); } continue; }
      const s = P.x < e.x ? -1 : 1, side = e.k === 'pincho' || e.k === 'morena' ? (e.side ? -1 : 1) : s; hurt(e, e.k === 'mina' ? 'erizo' : e.k, side * 260, 380); if (P.dead) return;
    }
  }
  // estela venenosa
  if (lvl('veneno') && P.st === 'fly') { trail.push({ x: P.x, y: P.y, t: .5 + .35 * lvl('veneno') }); for (const q of trail) q.t -= dt; trail = trail.filter(q => q.t > 0); for (const e of world.ents) if (e.brk && !e.dead && e.bad && abs(e.y - P.y) < 400) for (let i = 0; i < trail.length; i += 4) if (hypot(trail[i].x - e.x, trail[i].y - e.y) < e.r + 12) { kill(e); pearls(1); break; } }
  else if (trail.length) trail = [];
  // perlas
  const mr = (P.rocket > 0 ? 170 : 40 + 42 * lvl('iman')), base = P.r + 11;
  for (const q of world.pearls) { const dx = P.x - q.x, dy = P.y - q.y; if (abs(dy) > 260) continue; const d = hypot(dx, dy); if (d < base) { q.dead = 1; sfx.pearl(); const n = lvl('cultivo') && random() < .25 * lvl('cultivo') ? 3 : 1; pearls(n); if (n > 1) text(q.x, q.y + 14, '+3', '#fff'); puff(q.x, q.y, 0, 60, 5, .25, '#fff'); } else if (d < mr + 20 || q.go) { q.go = 1; const k = min(1, dt * (420 + 260 / max(.2, d / 60)) / d); q.x += dx * k; q.y += dy * k; } }
  // Ramón
  const lim = 640 - zoneNow * 26; if (R.go) R.y += (78 + zoneNow * 20 + min(60, run.t * .22) + (world.endless ? 40 : 0)) * dt * (R.sate > 0 ? .25 : 1); R.sate = max(0, R.sate - dt); if (P.y - R.y > lim) R.y = lerp(R.y, P.y - lim, 1 - exp(-5 * dt));
  if (P.y < R.y - 6 && P.rocket <= 0 && abs(P.x - 200) < 300) {
    R.chomp = .55; sfx.chomp(); R.sate = 1.6; P.y = R.y + 4;
    if (P.spare > 0) { P.spare--; M.brazo--; P.hp++; text(P.x, P.y + 70, '¡Se comió el brazo de sobra!', '#ffd94d'); }
    P.inv = 0; P.camu = 0; if (hurt(null, 'ramon', (200 - P.x) * .9, 980) && !P.dead) { run.bite++; P.ink = maxInk(); text(200, R.y + 130, '¡Puaj!', '#fff', 1.4); R.y -= 130; }
    if (P.dead) { G.dieT = .9; P.vy = 0; } return;
  }
  // altura, zonas, generación
  const h = max(0, floor(P.y / 10)); if (h > run.h) { run.h = h; run.clean = h - (run.cl0 || 0); run.cleanMax = max(run.cleanMax, run.clean); hooks.hud(); }
  const z = zoneIx(P.y); if (z > zoneNow) { zoneNow = z; run.zone = max(run.zone, z); hooks.zone(ZONES[z]); if (z === 2) { sfx.splash(); for (let i = 0; i < 34; i++) puff(P.x + (random() - .5) * 60, z * ZLEN, (random() - .5) * 420, 160 + random() * 520, 4 + random() * 8, .8 + random() * .5, i % 3 ? '#fff' : '#bfeeee', -900); shake(6); } }
  world.fill(G.cam + H * 2); world.prune(min(G.cam, R.y));
  if (!world.endless && hypot(P.x - 200, P.y - (MOON + 560)) < 560 + P.r && !run.moon) { run.moon = 1; run.h = max(run.h, MOON / 10); P.rocket = 0; land({ x: 200, y: MOON + 560, r: 560, k: 'luna' }, atan2(P.y - MOON - 560, P.x - 200), 0); G.st = 'win'; G.winT = 0; sfx.moon(); burst(P.x, P.y, 40, ['#ffd94d', '#fff', '#ff8fb1', '#5fd0c0'], 520); run.perl += 200; G.pend = 0; hooks.moon(); return; }
  if (G.pend && P.rocket <= 0) { G.pend = 0; openMut(); }
}
function takeItem(e) {
  e.dead = 1; burst(e.x, e.y, 16, ['#fff', '#ffd94d']);
  if (e.k === 'corazon') { if (P.hp >= maxHp()) { pearls(8); text(e.x, e.y, '+8 perlas', '#fff'); sfx.heal(); } else heal(1); }
  else if (e.k === 'cafe') { run.cafe++; P.rocket = 2.3; P.st = 'fly'; P.on = null; aim = null; sfx.cafe(); buzz(80); hooks.pop('¡Cafecito!', 0); }
  else if (e.k === 'lata') openMut(true);
}
function dying(dt) {
  G.dieT += dt; if (G.dieT < .9 || P.y > R.y + 10) { P.vy -= 1500 * dt; P.x = lerp(P.x, 200, dt * 2); P.y += P.vy * dt; P.x += P.vx * dt * .3; R.y += (G.cam + 90 - R.y) * min(1, dt * 5); R.open = 1; if (P.y <= R.y) { G.dieT = max(G.dieT, .9); } }
  if (P.y <= R.y + 10 && !P.eaten && G.dieT >= .3) { P.eaten = 1; R.chomp = 3; sfx.chomp(); shake(10); buzz(60); G.eat = 0; }
  if (P.eaten) { G.eat += dt; if (G.eat > .55 && !P.burp) { P.burp = 1; sfx.burp(); for (let i = 0; i < 9; i++) puff(200 + (random() - .5) * 60, R.y + 10, (random() - .5) * 160, 120 + random() * 160, 7 + random() * 9, .8, INK); } if (G.eat > 1.25 && G.st === 'play') { G.st = 'over'; run.h = max(run.h, 0); hooks.over(run); } }
  if (G.dieT > 3 && !P.eaten) P.y = R.y;
}

// ---------- brazos (verlet) ----------
function stepArms(dt, bx, by) {
  const cr = cos(P.rot), sr = sin(P.rot), stick = P.st === 'stick', damp = Math.pow(stick ? .9 : .94, dt * 60), Z = zoneAt(P.y);
  P.arms.forEach((a, i) => {
    const lx = (i - 3.5) * 3.5, ly = 10 + (i % 2) * 2, rx = bx + lx * cr - ly * sr, ry = by - (lx * sr + ly * cr);
    for (let j = 1; j < a.length; j++) { const q = a[j], vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp; q.px = q.x; q.py = q.y; q.x += vx + sin(G.real * 3 + i * 1.7 + j) * 9 * dt * (Z.water ? 2 : 1); q.y += vy - (Z.water ? 120 : 330) * dt * dt * (stick ? 6 : 2); }
    a[0].x = a[0].px = rx; a[0].y = a[0].py = ry;
    if (stick && i !== 3 && i !== 4) { const k = (i - 3.5) / 3.5, tip = a[5]; let tx, ty; if (P.on) { const an = P.ang + k * min(1.5, 52 / P.on.r); tx = P.on.x + cos(an) * (P.on.r + 1); ty = P.on.y + sin(an) * (P.on.r + 1); } else { tx = P.side ? W - WALL + 1 : WALL - 1; ty = P.y + k * 46 + 4; } const s = min(1, dt * 30); tip.x = lerp(tip.x, tx, s); tip.y = lerp(tip.y, ty, s); tip.px = tip.x; tip.py = tip.y; }
    for (let n = 0; n < 4; n++) for (let j = 1; j < a.length; j++) { const p = a[j - 1], q = a[j], dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy) || 1, L = 9; if (d > L) { const f = (d - L) / d, k = j === 1 ? 1 : .5; q.x -= dx * f * k; q.y -= dy * f * k; if (j > 1) { p.x += dx * f * .5; p.y += dy * f * .5; } } }
  });
}

// ---------- cuadro ----------
let last = 0, slowN = 0;
export function frame(now) {
  const rd = clamp((now - last) / 1000 || .016, 0, .05); last = now; G.real += rd;
  if (!G.low && G.real > 3) { slowN = rd > .024 ? slowN + 1 : max(0, slowN - .5); if (slowN > 70) { G.low = true; resize(); } }
  advance(rd); draw(rd); requestAnimationFrame(frame);
}
export function advance(rd) {
  if (G.st === 'play') {
    let ts = 1; if (aim) { aim.t += rd; if (P.st === 'fly' && P.ink > 0 && P.rocket <= 0) { const q = lvl('reflejo'), hold = 1.3 + q * .6; ts = lerp([.11, .075, .05][q], .55, clamp((aim.t - hold) / 1.2, 0, 1)); } else if (P.st === 'stick') ts = .55; }
    G.ts = lerp(G.ts, ts, 1 - exp(-rd * (ts < G.ts ? 26 : 12)));
    if (G.stop > 0) G.stop -= rd; else { let d = rd * G.ts; const n = Math.ceil(d / .0085); for (let i = 0; i < n && G.st === 'play'; i++) step(d / n); }
  } else if (G.st === 'menu') { G.t += rd; for (const e of world.ents) stepEnt(e, rd, G.t, { x: 0, y: -999 }, () => { }); }
  else if (G.st === 'win' || G.st === 'over') G.t += rd;
  const sd = G.st === 'mut' || G.st === 'pause' ? 0 : rd * (G.st === 'play' ? G.ts : 1);
  G.menuT = G.st === 'menu' ? 1 : max(0, G.menuT - rd * 1.7);
  const mt = G.menuT * G.menuT * (3 - 2 * G.menuT);
  let ct = P.y - H * lerp(.42, .52, mt); if (G.st !== 'menu' && !P.dead) ct = max(ct, R.y - 120); if (P.dead) ct = max(G.cam, R.y - 120); if (G.st === 'win') ct = P.y - H * .3;
  G.cam += (ct - G.cam) * (1 - exp(-rd * (ct > G.cam ? 7 : 5))); if (G.st !== 'mut' && G.st !== 'pause') G.shake *= exp(-rd * 9);
  for (const q of parts) { q.l -= sd; q.x += q.vx * sd; q.y += q.vy * sd; q.vy += q.g * sd; const k = exp(-sd * 3); q.vx *= k; if (!q.g) q.vy *= k; } parts = parts.filter(q => q.l > 0);
  for (const q of texts) q.t += rd; texts = texts.filter(q => q.t < 1.1); if (G.bolt && (G.bolt.t -= rd) <= 0) G.bolt = null; if (G.flash > 0) G.flash -= rd;
  P.dry = max(0, (P.dry || 0) - rd); P.moodT -= rd; if (P.moodT <= 0) P.mood = P.dead ? 'ouch' : (P.st === 'fly' && P.vy < -480) || (R && P.y - R.y < 150 && G.st === 'play') ? 'wow' : 'ok';
  P.blink -= rd; if (P.blink < -.12) P.blink = 1.5 + random() * 3; R.chomp = max(0, R.chomp - rd); R.blink -= rd; if (R.blink < -.14) R.blink = 2 + random() * 4;
  const k = 1 - exp(-rd * 13); P.sx = lerp(P.sx, 1, k); P.sy = lerp(P.sy, 1, k);
  let tr = 0; if (P.dead) tr = P.rot + rd * 9; else if (P.st === 'fly') { const v = hypot(P.vx, P.vy); if (v > 60) tr = atan2(P.vx, P.vy); else tr = P.rot; } else if (P.on) tr = P.on.k === 'luna' ? atan2(cos(P.ang), sin(P.ang)) : atan2(cos(P.ang), sin(P.ang)) * .55; else tr = P.side ? -.55 : .55;
  if (!P.dead && abs(tr) > 1.9 && P.st === 'fly') tr = Math.sign(tr) * 1.9; // que no quede cabeza abajo
  let dr = tr - P.rot; dr -= Math.round(dr / TAU) * TAU; P.rot += P.dead ? dr : dr * (1 - exp(-rd * 14 * (aim ? .5 : 1)));
  // cuerpo estirado al apuntar
  let bx = P.x, by = P.y; if (aim && aim.p > 0 && P.st === 'stick') { bx -= aim.dx * aim.p * 13; by -= aim.dy * aim.p * 13; } P.bx = lerp(P.bx ?? bx, bx, 1); P.by = by;
  const lx = aim && aim.p > 0 ? aim.dx : P.st === 'fly' ? clamp(P.vx / 400, -1, 1) : sin(G.real * .7) * .6, ly = aim && aim.p > 0 ? -aim.dy : P.st === 'fly' ? clamp(-P.vy / 500, -1, 1) : G.st === 'menu' ? -.9 : -.3; P.look[0] = lerp(P.look[0], lx, .2); P.look[1] = lerp(P.look[1], ly, .2);
  if (sd > 0) stepArms(min(.033, sd), P.bx, P.by);
  if (wipe) { wipe.t += rd * 2.6; if (wipe.t >= 1 && !wipe.done) { wipe.done = true; wipe.fn(); } if (wipe.t >= 2.1) wipe = null; }
  const Z = zoneAt(P.y); mood(G.st === 'mut' || G.st === 'pause' ? 420 : Z.water ? (G.st === 'menu' ? 900 : 1300 + zoneNow * 500) : 17000, G.st === 'play' && G.ts < .5 ? .8 : 1); music(zoneNow >= 3 && G.st !== 'menu' ? 1 : 0);
}

function draw() {
  const k = S * dpr, t = G.t, cam = G.cam, sh = G.shake, Y = y => H - (y - cam); c.setTransform(k, 0, 0, k, (ox + (sh ? (random() - .5) * sh * S : 0)) * dpr, (sh ? (random() - .5) * sh * S : 0) * dpr);
  A.backdrop(c, cam, H, X0 - 8, X1 + 8, G.real); if (!G.low) A.ambient(c, cam, H, G.real);
  const mt = G.menuT * G.menuT * (3 - 2 * G.menuT);
  if (mt > 0) A.moon(c, 200, H * .2 - (1 - mt) * 420, 142, t); // la Luna del póster
  if (!world.endless && cam + H > MOON - 40) A.moon(c, 200, Y(MOON + 560), 560, t);
  c.lineJoin = 'round';
  A.walls(c, cam, H, X0 - 8, X1 + 8);
  c.fillStyle = INK; c.globalAlpha = .55; for (const s of stains) { const y = Y(s.y); if (y < -40 || y > H + 40) continue; c.beginPath(); for (const [x, yy, r] of s.b) { c.moveTo(s.x + x + r, y + yy); c.arc(s.x + x, y + yy, r, 0, TAU); } c.fill(); } c.globalAlpha = 1;
  const at = (o, f) => { const y = Y(o.y); if (y < -330 || y > H + 330) return; c.save(); c.translate(o.x, y); f(y); c.restore(); };
  const big = () => { if (mt > 0) { const z = 1 + mt * .5; c.translate(200, Y(-20)); c.scale(z, z); c.translate(-200, -Y(-20)); } }; // en la portada el pulpo es protagonista
  for (const p of world.plats) if (!p.dead) { if (mt > 0 && p.k === 'base') { c.save(); big(); at(p, () => A.plat(c, p, G.real, zoneAt(p.y))); c.restore(); } else if (mt < 1) at(p, () => A.plat(c, p, G.real, zoneAt(p.y))); }
  let i = 0; c.globalAlpha = 1;
  if (mt < .5) for (const q of world.pearls) if (!q.dead) { const y = Y(q.y); if (y > -20 && y < H + 20) A.pearl(c, q.x, y, G.real, i++); }
  if (mt < .5) for (const e of world.ents) if (!e.dead) { if (e.k === 'meteoro') { if (e.st === 1) { c.save(); c.setLineDash([10, 10]); c.lineDashOffset = -G.real * 60; c.beginPath(); c.moveTo(e.x, Y(e.y)); c.lineTo(e.x - e.dir * 310, Y(e.y - 620)); c.lineWidth = 4; c.strokeStyle = 'rgba(255,217,77,.6)'; c.stroke(); c.restore(); c.save(); c.translate(clamp(e.x, 50, 350), max(105, Y(e.y))); A.bang(c, G.real); c.restore(); } if (e.st !== 2) continue; } at(e, () => A.ent(c, e, t, P, zoneAt(e.y))); }
  for (const q of trail) { c.fillStyle = 'rgba(43,127,255,.35)'; c.beginPath(); c.arc(q.x, Y(q.y), 9 * min(1, q.t * 2), 0, TAU); c.fill(); }
  for (const q of parts) { c.fillStyle = q.col; c.globalAlpha = min(1, q.l / q.L * 1.6); c.beginPath(); c.arc(q.x, Y(q.y), q.r * (q.l / q.L * .7 + .3), 0, TAU); c.fill(); } c.globalAlpha = 1;
  if (G.bolt) for (const b of G.bolt.more) { c.beginPath(); c.moveTo(P.x, Y(P.y)); for (let n = 1; n < 5; n++) c.lineTo(lerp(P.x, b[0], n / 5) + (random() - .5) * 26, Y(lerp(P.y, b[1], n / 5)) + (random() - .5) * 26); c.lineTo(b[0], Y(b[1])); A.pen(c, 0, 10); c.lineWidth = 5; c.strokeStyle = '#ffd94d'; c.stroke(); }
  // Ramón: atrás, pulpo, adelante
  const cl = clamp(1 - (P.y - R.y - 60) / 300, 0, 1), open = R.chomp > 0 ? (R.chomp > 1 ? 7 : lerp(6, 34, abs(cos(R.chomp * 17)))) : 26 + cl * 20 + sin(G.real * 2) * 3;
  const mw = G.st === 'menu' ? (G.sheet ? .7 : 1) : mt, my = Y(R.y), rm = { t: G.real, ry: lerp(open, H * .152, mt), look: P.x - 200, hat: ZONES[min(zoneNow, 5)].hat, blink: R.blink < 0, below: H }, ry = lerp(my, H * .8, mt), showR = ry < H + 260;
  if (showR) at2(200, ry, () => A.ramonBack(c, rm));
  if (aim && aim.p > 0 && canLaunch()) aimLine(Y);
  if (!P.eaten || R.chomp > 2.9) { c.save(); big(); player(Y); c.restore(); }
  if (showR) at2(200, ry, () => A.ramonFront(c, rm));
  c.textAlign = 'center'; for (const q of texts) { const e = min(1, q.t * 8), s = (e < 1 ? .5 + e * .7 : 1.2 - min(.2, (q.t - .125) * 2)) * q.z; c.save(); c.globalAlpha = q.t > .8 ? 1 - (q.t - .8) / .3 : 1; c.translate(q.x, Y(q.y + q.t * 36)); c.scale(s, s); c.font = '800 19px Gabarito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(q.s, 0, 0); c.fillStyle = q.col; c.fillText(q.s, 0, 0); c.restore(); }
  if (G.st === 'play' && G.hintA && !aim) finger(Y);
  if (G.ts < .5 && G.st === 'play' && aim) { c.fillStyle = `rgba(29,18,51,${(.5 - G.ts) * .32})`; c.fillRect(X0 - 9, -9, X1 - X0 + 18, H + 18); }
  if (G.flash > 0) { c.fillStyle = `rgba(255,81,66,${G.flash * 2.6})`; c.fillRect(X0 - 9, -9, X1 - X0 + 18, H + 18); }
  if (wipe) { const u = wipe.t, D = hypot(X1 - X0, H) * .62; c.fillStyle = INK; c.beginPath(); if (u < 1) { const r = D * u * u; for (let n = 0; n <= 40; n++) { const a = n / 40 * TAU, q = r * (1 + sin(a * 7) * .07 + sin(a * 3 + 1) * .06); c.lineTo(200 + cos(a) * q, H / 2 + sin(a) * q); } c.fill(); } else { const r = D * (u - 1) ** 2 * 1.3; c.rect(X0 - 9, -9, X1 - X0 + 18, H + 18); for (let n = 40; n >= 0; n--) { const a = n / 40 * TAU, q = r * (1 + sin(a * 6) * .07); n === 40 ? c.moveTo(200 + cos(a) * q, H / 2 + sin(a) * q) : c.lineTo(200 + cos(a) * q, H / 2 + sin(a) * q); } c.fill('evenodd'); } }
}
function at2(x, y, f) { c.save(); c.translate(x, y); f(); c.restore(); }
function player(Y) {
  const s = A.skinAt(SKINS.find(q => q.id === save.d.skin) || SKINS[0], G.real); if (P.inv > 0 && P.mood !== 'ouch' && !P.dead && floor(P.inv * 14) % 2) c.globalAlpha = .45; if (P.camu > 0) c.globalAlpha = .35;
  A.arms(c, P.arms.map(a => a.map(q => [q.x, Y(q.y)])), s); c.save(); c.translate(P.bx, Y(P.by));
  if (P.pico > 0) A.circ(c, 0, 0, 31, 'rgba(255,194,46,.3)', 4, '#ffc22e');
  const q = aim && P.st === 'stick' ? 1 + aim.p * .16 : 1; A.octo(c, { rot: P.rot, sx: P.sx / q, sy: P.sy * q, lx: P.look[0], ly: P.look[1], blink: P.blink < 0, mood: P.mood, t: G.real }, s, save.d.hat); c.restore(); c.globalAlpha = 1;
  // cargas de tinta, al lado del pulpo para no sacar la vista de la acción
  if (G.st === 'play' && P.st === 'fly' && !P.dead && P.rocket <= 0) { const n = maxInk(), y = Y(P.by) - 54, sh = P.dry ? sin(P.dry * 60) * 4 : 0; for (let i = 0; i < n; i++) { const x = P.bx + (i - (n - 1) / 2) * 15 + sh; c.beginPath(); c.moveTo(x, y - 8); c.bezierCurveTo(x + 7, y + 1, x + 5, y + 7, x, y + 7); c.bezierCurveTo(x - 5, y + 7, x - 7, y + 1, x, y - 8); A.pen(c, i < P.ink ? INK : 'rgba(255,255,255,.35)', 2.2, P.dry ? '#ff5142' : MILK); } }
}
function aimLine(Y) {
  const [vx0, vy0] = launchVel(aim.dx, aim.dy, aim.p), Z = zoneAt(P.y); let x = P.x, y = P.y, vx = vx0, vy = vy0, n = 0;
  for (let i = 0; i < 66; i++) { const d = 1 / 90; vy -= Z.g * d; if (Z.drag) { const k = exp(-Z.drag * d); vx *= k; vy *= k; } x += vx * d; y += vy * d; if (x < WALL + 13 || x > W - WALL - 13) { A.circ(c, clamp(x, WALL + 13, W - WALL - 13), Y(y), 10, 'rgba(255,255,255,.25)', 3, '#fff'); break; } if (i % 5 === 3) { const r = 6 - n * .3; A.circ(c, x, Y(y), max(2, r), '#fff', 2.4); n++; } }
}
function finger(Y) { // manito del tutorial
  const u = (G.real * .55) % 1, e = u < .65 ? min(1, u / .55) : 1, d = e * e * (3 - 2 * e) * 84, x = 268, y = Y(P.y) + 6, a = u > .8 ? 1 - (u - .8) / .2 : min(1, u * 8);
  c.save(); c.globalAlpha = a; A.circ(c, x, y, 12, 'rgba(255,255,255,.25)', 3, '#fff'); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + d); A.pen(c, 0, 11); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); A.circ(c, x, y + d, 21, '#fff', 4); A.circ(c, x, y + d, 9, '#ff5142', 0);
  if (u < .65) for (let i = 1; i <= 6; i++) A.circ(c, P.x, Y(P.y) - 34 - i * 17 * (d / 84), 5 - i * .4, '#fff', 2.4); c.restore();
}
export const view = () => ({ S, H, aim });
