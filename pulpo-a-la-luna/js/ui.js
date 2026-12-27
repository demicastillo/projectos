// Interfaz: portada, marcador, paneles, tienda y misiones.
import { MUTS, HATS, SKINS, MISSIONS, DEATH, MOON } from './data.js';
import * as g from './game.js';
import { G, hooks } from './game.js';
import * as A from './art.js';
import { sfx, unlock, setOpt, suspend, opts } from './audio.js';
import { save, store } from './save.js';

const $ = s => document.querySelector(s), nf = n => Math.round(n).toLocaleString('es-AR');
const sheet = $('#sheet'), veil = $('#veil'), hud = $('#hud'), menu = $('#menu');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
Object.assign(opts, save.d.opts);

// ---------- marcador ----------
const HEART = '<svg viewBox="0 0 28 27"><path d="M14 25C3 17 1 12 3 7c2-5 9-5 11 1 2-6 9-6 11-1 2 5 0 10-11 18z" fill="#ff5f7e" stroke="#1d1233" stroke-width="3" stroke-linejoin="round"/></svg>';
let hpS = '', altS = -1, barS = '';
hooks.hud = full => {
  if (full) { hud.hidden = false; hpS = ''; altS = -1; barS = ''; }
  const P = g.P, r = g.run, hk = P.hp + '/' + g.maxHp();
  if (hk !== hpS) { const old = +hpS.split('/')[0]; hpS = hk; const h = $('#hearts'); h.innerHTML = HEART.repeat(g.maxHp()); h.setAttribute('aria-label', `${P.hp} corazones`); [...h.children].forEach((e, i) => { if (i >= P.hp) e.classList.add('off'); if (old > P.hp && i === P.hp) e.classList.add('beat'); }); }
  if (r.h !== altS) { altS = r.h; $('#alt b').textContent = nf(r.h); }
  const k = Math.min(1, r.bar / g.need()), bs = (k * 100).toFixed(0) + '%'; if (bs !== barS) { barS = bs; $('#bar i').style.width = bs; $('#bar').classList.toggle('near', k > .8); }
};
let ht; hooks.hint = (s, d) => { clearTimeout(ht); const h = $('#hint'); if (s) h.textContent = s; h.classList.toggle('on', !!s); if (s && d) ht = setTimeout(() => h.classList.remove('on'), d * 1000); };
const replay = e => { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
hooks.zone = z => { $('#zone h2').textContent = z.name; $('#zone p').textContent = z.sub; replay($('#zone')); };
hooks.pop = s => { $('#combo').textContent = s; replay($('#combo')); };

// ---------- paneles ----------
function open(...nodes) { sheet.replaceChildren(...nodes); sheet.hidden = veil.hidden = false; sheet.scrollTop = 0; }
function close() { sheet.hidden = veil.hidden = true; sheet.replaceChildren(); }
function can(cls, ...kids) { const c = el('div', 'can'), l = el('div', 'lab ' + cls); l.append(...kids); c.append(l); return c; }
function btn(txt, fn, cls = '') { const b = el('button', cls, txt); b.onclick = () => { sfx.ui(); fn(b); }; return b; }
function act(...b) { const d = el('div', 'act'); d.append(...b); return d; }

hooks.mut = list => {
  let done = false; const cards = list.map((m, i) => {
    const b = el('button', 'mut'); b.style.setProperty('--k', m.c); b.style.animationDelay = i * .06 + 's'; const p = el('div', 'pic'); p.innerHTML = m.ic; const t = el('div'), n = g.mutLvl(m.id);
    t.append(el('b', '', m.name), el('span', '', m.txt)); if (m.max > 1) t.append(el('em', '', `Nivel ${n + 1} de ${m.max}`)); b.append(p, t);
    const born = performance.now(); b.onclick = () => { if (done || performance.now() - born < 350) return; done = true; sfx.buy(); cards.forEach(c => c.classList.add(c === b ? 'go' : 'no')); setTimeout(() => { close(); g.pickMut(m.id); }, 330); }; return b;
  });
  if (!cards.length) { g.pickMut(null); return; }
  open(el('h2', 't', 'Elegí una lata'), ...cards);
};

function missionRow(m, v, ok) { const d = el('div', 'm' + (ok ? ' ok' : '')), p = el('p'), r = el('span'); r.append(el('i', 'pearl'), String(m.r)); p.append(el('span', '', (ok ? 'Cumplida: ' : '') + m.t), r); const b = el('div', 'g'), i = el('i'); i.style.width = Math.min(100, v / m.n * 100) + '%'; b.append(i); d.append(p, b); return d; }
const VAL = { h: r => r.h, perl: r => r.perl, combo: r => r.cmax, pop: r => r.pops, zone: r => r.zone, mut: r => r.mut, cafe: r => r.cafe, clean: r => Math.max(r.cleanMax, r.clean), bite: r => r.bite, daily: r => r.daily, moon: r => r.moon };
function settle(r) { // cobra misiones y guarda la partida
  const d = save.d, rows = [], taken = [...d.act]; let bonus = 0; d.act = d.act.map(id => {
    const m = MISSIONS.find(q => q.id === id); if (!m) return id; const v0 = VAL[m.k](r), v = m.cum ? (d.cum[id] = (d.cum[id] || 0) + v0) : v0; const ok = v >= m.n; rows.push(missionRow(m, v, ok));
    if (!ok) return id; bonus += m.r; d.done.push(id); const nx = MISSIONS.find(q => !d.done.includes(q.id) && !taken.includes(q.id)); if (nx) taken.push(nx.id); return nx ? nx.id : 0;
  }).filter(Boolean);
  const rec = r.h > d.best && r.h > 0; d.best = Math.max(d.best, r.h); d.pearls += r.perl + bonus; d.runs++; let drec = false;
  if (r.daily) { const k = today(); if (d.daily.d !== k) d.daily = { d: k, best: 0 }; drec = r.h > d.daily.best; d.daily.best = Math.max(d.daily.best, r.h); }
  store(); return { rows, rec, drec, bonus };
}
function stats(r) { const s = el('div', 'stats'); for (const [v, t] of [[r.perl, 'perlas'], ['x' + r.cmax, 'mejor racha'], [r.pops, 'rebotes']]) { const d = el('div'); d.append(el('b', '', typeof v === 'number' ? nf(v) : v), t); s.append(d); } return s; }
hooks.over = r => {
  hud.hidden = true; hooks.hint(''); const z = settle(r), L = DEATH[r.cause] || DEATH.ramon, kids = [el('h2', '', L[Math.floor(Math.random() * L.length)])], n = el('div', 'num', nf(r.h)); n.append(el('small', '', ' m')); kids.push(n);
  if (r.daily) kids.push(z.drec ? el('span', 'new', 'Tu mejor marca de hoy') : el('p', 'sub', `Tu mejor de hoy: ${nf(save.d.daily.best)} m`)); else kids.push(z.rec ? el('span', 'new', 'Récord nuevo') : el('p', 'sub', `Tu récord: ${nf(save.d.best)} m`));
  kids.push(stats(r)); if (r.picks.length) { const p = el('div', 'picks'); for (const id of r.picks) { const s = el('i'); s.innerHTML = MUTS.find(m => m.id === id).ic; p.append(s); } kids.push(p); }
  const b = [btn('Otra vez', () => go(r.daily), 'big')], rw = el('div', 'row'); rw.append(btn('Portada', home), r.daily ? btn('Copiar marca', async e => { try { await navigator.clipboard.writeText(`Pulpo a la Luna, reto del ${new Date().toLocaleDateString('es-AR')}: ${nf(r.h)} m, racha x${r.cmax}, ${nf(r.perl)} perlas. ¿Me ganás?`); e.textContent = 'Copiada'; } catch { e.textContent = 'No se pudo copiar'; } }) : btn('Ropero', () => { home(); shop(); })); b.push(rw);
  const P = [can('', ...kids)]; if (z.rows.length) P.push(can('mi', el('h3', '', 'Misiones'), ...z.rows)); const foot = act(...b); foot.classList.add('foot'); open(...P, foot); if (z.bonus) sfx.buy();
};
hooks.moon = () => {
  hud.hidden = true; setTimeout(() => { const r = g.run; open(can('', el('h2', '', '¡Llegaste a la Luna!'), el('p', 'sub', 'El primer pulpo en la historia. Ramón mira desde abajo y no lo puede creer.'), stats(r)), act(btn('Seguir a la cara oculta', () => { close(); G.st = 'gap'; g.transition(g.goBeyond); }, 'big'), btn('Quedarse acá', () => { r.cause = 'luna'; close(); G.st = 'over'; hooks.over(r); }))); }, 1700);
};
DEATH.luna = ['Una vista increíble.'];

// ---------- pausa y ajustes ----------
function toggles() { return [['music', 'Música'], ['sfx', 'Sonidos y vibración'], ['inv', 'Saltar hacia donde arrastro']].map(([k, t]) => { const b = el('button', 'set', t); b.append(el('i')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', save.d.opts[k]); b.onclick = () => { const v = save.d.opts[k] = !save.d.opts[k]; b.setAttribute('aria-checked', v); if (k !== 'inv') setOpt(k, v); sfx.ui(); store(); }; return b; }); }
function pause() { if (G.st !== 'play' || g.P.dead) return; G.st = 'pause'; open(can('ro', el('h2', '', 'Pausa'), ...toggles()), act(btn('Seguir', resume, 'big'), btn('Abandonar', home))); }
function resume() { close(); G.st = 'play'; G.ts = .05; }
$('#pause').onclick = () => { sfx.ui(); pause(); };
$('#gear').onclick = () => { unlock(); sfx.ui(); open(can('ro', el('h2', '', 'Ajustes'), ...toggles()), act(btn('Listo', close, 'big'))); };
addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'p') { if (G.st === 'pause') resume(); else if (G.st === 'menu' && !sheet.hidden) close(); else pause(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(true); } else suspend(false); });

// ---------- misiones y ropero ----------
$('#bMiss').onclick = () => { unlock(); sfx.ui(); const d = save.d, rows = d.act.map(id => MISSIONS.find(m => m.id === id)).filter(Boolean).map(m => missionRow(m, m.cum ? d.cum[m.id] || 0 : 0, false)); open(can('mi', el('h2', '', 'Misiones'), ...(rows.length ? rows : [el('p', 'sub', 'Las hiciste todas. No queda nada que enseñarte.')]), el('p', 'sub', `${d.done.length} de ${MISSIONS.length} cumplidas`)), act(btn('Volver', close, 'big'))); };
function preview(cv, skin, hat) { const c = cv.getContext('2d'); cv.width = cv.height = 180; c.scale(1.86, 1.86); c.translate(48, 62); const s = A.skinAt(skin, 5); A.arms(c, Array.from({ length: 8 }, (_, i) => { const k = i - 3.5; return Array.from({ length: 6 }, (_, j) => [k * 3.4 + Math.sign(k) * j * (1 + Math.abs(k) * 1.25), 9 + j * 5.2 - (j * j) * (.35 + Math.abs(k) * .2)]); }), s); A.octo(c, { t: 1, lx: 0, ly: 0, mood: 'ok' }, s, hat); }
function shop() {
  const d = save.d, purse = el('p', 'sub'); const redraw = () => { const y = sheet.scrollTop; shop(); sheet.scrollTop = y; }; purse.append(el('i', 'pearl'), nf(d.pearls) + ' perlas');
  const grid = (list, key) => { const w = el('div', 'grid'); for (const it of list) { const own = d.own.includes(it.id), on = d[key] === it.id, b = el('button', 'it' + (on ? ' on' : '')), cv = el('canvas'); preview(cv, key === 'skin' ? it : SKINS.find(s => s.id === d.skin), key === 'hat' ? it.id : d.hat); const s = el('small', !own && d.pearls < it.p ? 'low' : ''); if (own) s.textContent = on ? 'Puesto' : 'Usar'; else s.append(el('i', 'pearl'), nf(it.p)); b.append(cv, it.name, s); b.setAttribute('aria-pressed', on); b.onclick = () => { if (own) { d[key] = it.id; sfx.ui(); } else if (d.pearls >= it.p) { d.pearls -= it.p; d.own.push(it.id); d[key] = it.id; sfx.buy(); } else { sfx.no(); s.textContent = `Faltan ${nf(it.p - d.pearls)}`; return; } store(); paint(); redraw(); }; w.append(b); } return w; };
  open(can('ro', el('h2', '', 'Ropero'), purse, grid(HATS, 'hat'), el('h3', '', 'Color de piel'), grid(SKINS, 'skin')), act(btn('Volver', close, 'big')));
}
$('#bHats').onclick = () => { unlock(); sfx.ui(); shop(); };

// ---------- flujo ----------
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const seed = daily => daily ? hash('pulpo' + today()) : (Math.random() * 2 ** 32) >>> 0;
function paint() { const d = save.d; $('#purse b').textContent = nf(d.pearls); $('#best').textContent = d.best ? `Tu récord: ${nf(d.best)} m` : `La Luna queda a ${nf(MOON / 10)} m`; }
function begin() { menu.classList.add('out'); setTimeout(() => { menu.hidden = true; }, 250); g.start(); }
function go(daily) { close(); G.st = 'gap'; g.transition(() => { g.reset(seed(daily), !!daily); G.menuT = 0; G.cam = g.P.y - g.view().H * .42; g.start(); if (daily) hooks.hint('Reto del día: el mismo recorrido para todos', 3); }); }
function home() { close(); hud.hidden = true; hooks.hint(''); G.st = 'gap'; g.transition(() => { g.reset(seed()); G.st = 'menu'; menu.hidden = false; menu.classList.remove('out'); paint(); }); }
$('#play').onclick = () => { unlock(); if (G.st === 'menu') begin(); };
$('#bDaily').onclick = () => { unlock(); sfx.ui(); if (G.st !== 'menu') return; const b = save.d.daily.d === today() ? save.d.daily.best : 0; open(can('', el('h2', '', 'Reto del día'), el('p', 'sub', 'El recorrido de hoy es igual para todos y mañana cambia. Intentos ilimitados; cuenta el mejor.'), el('div', 'num', b ? nf(b) + ' m' : '¿?')), act(btn('Jugar el reto', () => { menu.classList.add('out'); setTimeout(() => { menu.hidden = true; }, 250); go(true); }, 'big'), btn('Volver', close))); };
addEventListener('pointerdown', unlock, { capture: true });
save.onload = () => { for (const k of ['music', 'sfx']) setOpt(k, save.d.opts[k]); if (G.st === 'menu') paint(); };

{ // grano de papel impreso
  const k = document.createElement('canvas'); k.width = k.height = 160; const c = k.getContext('2d'), im = c.createImageData(160, 160); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 130; } c.putImageData(im, 0, 0); $('#grain').style.cssText = `background:url(${k.toDataURL()});background-size:110px`;
}
g.resize(); g.reset(seed()); paint(); requestAnimationFrame(g.frame);
if (location.hash === '#dev') window.__g = { g, save, hooks, go, store };
