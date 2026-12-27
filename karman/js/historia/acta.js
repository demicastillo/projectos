// La Reconstrucción: un vuelo es una línea. Se cambia el peso, los flaps o la nafta y se vuela el dibujo hasta que la línea pase por las pruebas.
import { Avion, PASO } from '../fisica/avion.js';
import { Viento } from '../fisica/viento.js';
import { suelo as sueloMundo, pisoFisico, superficie } from '../mundo/relieve.js';
import { h, boton, Lienzo, lim, fuentes, papel, hojaEn, renglones, mesa, azarFijo, TINTA, LAPIZ, ROJO, enPapel } from './comun.js';
export const ACTA = ['Que la aeronave despegó con el peso reglamentario.', 'Que la piloto perdió el control a 12.000 metros.', 'Que no había otras aeronaves en la zona.', 'Que la carga consistía en instrumental científico.', 'Que la aeronave se precipitó al lago.', 'Que la piloto falleció.'];

const SIL = {
  tero: (c) => { c.moveTo(26, 0); c.quadraticCurveTo(16, -4.5, 4, -4.5); c.lineTo(-15, -4); c.lineTo(-22, -13); c.lineTo(-26, -13); c.lineTo(-24, 0); c.lineTo(-25, 3); c.quadraticCurveTo(0, 5, 26, 0); },
  meteor: (c) => { c.moveTo(24, 1); c.quadraticCurveTo(14, -7, 4, -5); c.lineTo(-14, -3); c.lineTo(-21, -13); c.lineTo(-25, -13); c.lineTo(-24, 0); c.quadraticCurveTo(0, 6, 24, 1); },
  mustang: (c) => { c.moveTo(24, 0); c.lineTo(20, -4); c.lineTo(9, -4.5); c.quadraticCurveTo(3, -10, -3, -5); c.lineTo(-17, -3); c.lineTo(-21, -11); c.lineTo(-25, -10); c.lineTo(-24, 0); c.lineTo(-6, 5); c.lineTo(-2, 8); c.lineTo(4, 4); c.lineTo(22, 4); },
  bomba: (c) => { c.moveTo(14, 0); c.quadraticCurveTo(8, -5, -4, -4); c.lineTo(-10, -1); c.lineTo(-14, -6); c.lineTo(-14, 6); c.lineTo(-10, 1); c.lineTo(-4, 4); c.quadraticCurveTo(8, 5, 14, 0); },
};
export function trazo(c, P, X, Y, color, ancho, tiembla = .6) { if (P.length < 2) return; c.strokeStyle = color; c.lineWidth = ancho; c.lineJoin = c.lineCap = 'round'; c.beginPath(); let ax = 1e9, ay = 1e9; P.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (i && i < P.length - 1 && Math.hypot(x - ax, y - ay) < 3) return; ax = x; ay = y; const u = x + (azarFijo(i) - .5) * tiembla, w = y + (azarFijo(i + 9) - .5) * tiembla; if (i) c.lineTo(u, w); else c.moveTo(u, w); }); c.stroke(); }

export class Mesa {
  constructor(H, def) { this.H = H; this.k = H.k; this.def = def; this.v = {}; for (const q of def.variables || []) this.v[q.k] = q.ini ?? q.min; this.fase = 'mesa'; this.P = []; this.viejas = []; this.ok = {}; this.mejores = {}; this.dedo = 0; this.n = 0; this.t = 0; this.ult = null; this.acel = 1; }
  async abrir(cont, D) {
    this.D = D; this.cont = cont; await fuentes(); const l = this.l = new Lienzo(D, cont); this.panel = h('div', { class: 'mesa' }); cont.append(this.panel); let y0 = 0;
    l.abajo = (p, id) => { this.id = id; y0 = p.y; }; l.mueve = (p, id) => { if (id === this.id) this.dedo = lim((p.y - y0) / 62, -1, 1) * (this.k.ctl().invertida ? -1 : 1); }; l.arriba = () => { this.dedo = 0; };
    this.tec = (e) => { const s = e.type === 'keydown'; if (e.code === 'ArrowDown') this.tk = s ? 1 : 0; if (e.code === 'ArrowUp') this.tk = s ? -1 : 0; }; addEventListener('keydown', this.tec); addEventListener('keyup', this.tec); this.pintar(); this.dibujar();
  }
  empezar(D) { D.guia(this.def.texto || ''); this.def.alEmpezar?.(this, D); }
  cerrar() { removeEventListener('keydown', this.tec); removeEventListener('keyup', this.tec); }
  pintar() {
    const F = this.def, son = this.k.son; this.panel.replaceChildren(...(F.variables || []).map((q) => { const L = q.ops, i = L ? L.findIndex((o) => o[0] === this.v[q.k]) : 0, pone = (d) => { this.v[q.k] = L ? L[lim(i + d, 0, L.length - 1)][0] : lim(this.v[q.k] + d * q.paso, q.min, q.max); q.suena ? son.golpe(.35, 70) : son.clic(); this.pintar(); }; const sigue = (d) => { if (L) return; let n = 0; const fin = () => { clearTimeout(t); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); }, va = () => { n++; pone(n > 9 ? d * 5 : d); t = setTimeout(va, n > 9 ? 170 : 110); }; let t = setTimeout(va, 420); addEventListener('pointerup', fin); addEventListener('pointercancel', fin); }; return h('div', { class: 'var' }, h('button', { on: () => pone(-1), onpointerdown: () => sigue(-1), 'aria-label': `Menos ${q.n}`, ...(L ? i === 0 : this.v[q.k] <= q.min) ? { disabled: '' } : {} }, '−'), h('p', {}, q.n, h('b', {}, L ? L[i][1] : q.fmt(this.v[q.k]))), h('button', { on: () => pone(1), onpointerdown: () => sigue(1), 'aria-label': `Más ${q.n}`, ...(L ? i === L.length - 1 : this.v[q.k] >= q.max) ? { disabled: '' } : {} }, '+')); }));
    this.panel.hidden = this.fase !== 'mesa'; this.D.botones(this.fase === 'mesa' ? boton(this.n ? 'Volarlo de nuevo' : F.boton || 'Volar el dibujo', () => this.volar(), true) : this.fase === 'vuelo' && F.accion && !F.accion.usada ? boton(F.accion.n, () => F.accion.f(this)) : null, this.fase === 'vuelo' ? boton('Soltar el lápiz', () => this.acabar()) : null);
  }
  volar() {
    if (this.def.propio) return this.volarPropio(); const F = this.def, d = F.datos(this.v), w = new Viento({ nombre: 'papel', viento: F.viento || 0, turbulencia: 0 }), a = this.a = new Avion(d, { suelo: F.suelo || pisoFisico, superficie, viento: w }); a.asistido = true; const s = F.salida(this.v);
    a.reiniciar({ tren: 1, flaps: d.flaps[s.pf || 0], acelerador: 1, sentido: 1, combustible: 1, ...s }); a.inmune = true; a.camaras = s.camaras ?? 1; Object.assign(a.mando, { acelerador: 1, freno: 0, flaps: s.pf || 0, tren: s.tren ?? 1, cabeceo: 0 }); a.eventos.length = 0; if (this.P.length) this.viejas.push(this.P); if (this.viejas.length > 5) this.viejas.shift();
    this.P = [[this.eje(a, 0), a.y, 0]]; this.ok = {}; this.dist = {}; this.tv = 0; this.resto = 0; this.x = {}; this.fase = 'vuelo'; this.dedo = 0; this.n++; this.k.son.hoja(); this.D.guia(F.enVuelo || ''); F.alVolar?.(this); this.pintar();
  }
  // Un dibujo con su propio móvil, para lo que un avión común no puede
  volarPropio() { const F = this.def; if (this.P.length) this.viejas.push(this.P); if (this.viejas.length > 5) this.viejas.shift(); this.x = {}; const a = this.a = F.propio(this.v, this); this.P = [[a.x, a.y, 0]]; this.ok = {}; this.dist = {}; this.tv = 0; this.resto = 0; this.fase = 'vuelo'; this.dedo = 0; this.n++; this.k.son.hoja(); this.D.guia(F.enVuelo || ''); if (F.accion) F.accion.usada = 0; F.alVolar?.(this); this.pintar(); }
  // Abajo va el lugar o, si el dibujo lo pide, el minuto
  eje(a, t) { return this.def.eje ? this.def.eje(a, t) : a.x; }
  // Qué tan cerca pasó de cada prueba. Una prueba puede pedir lugar, altura y también el minuto
  mirar(a, t, ev) {
    for (const m of this.def.marcas) { if (this.ok[m.id] || m.ev && m.ev !== ev || !m.ev && ev) continue; const dx = m.x === undefined ? 0 : (a.x - m.x) / m.rx, dy = m.y === undefined ? 0 : (a.y - m.y) / m.ry, dt = m.t === undefined ? 0 : (t - m.t) / m.rt, q = Math.hypot(dx, dy, dt); if (q < (this.dist[m.id]?.q ?? 1e9)) this.dist[m.id] = { q, dx, dy, dt, x: a.x, y: a.y, t }; if (q <= 1) { this.ok[m.id] = 1; this.k.son.campanita(); } }
  }
  acabar() {
    if (this.fase !== 'vuelo') return; const F = this.def; this.fase = 'mira'; this.k.son.quieto(); this.pintar(); const M = F.marcas, bien = M.every((m) => this.ok[m.id]) && (!F.exige || F.exige(this) === true);
    if (bien) { this.k.son.sello(); this.D.guia(F.hecho ? F.hecho(this.v) : 'Pasa por todas'); const r = { v: { ...this.v }, P: this.P, n: this.n, x: this.x }; (async () => { await this.D.espera(1.2); await F.cierre?.(this.D, this); this.D.fin(r); })(); return; }
    const falta = M.find((m) => !this.ok[m.id]), q = falta && this.dist[falta.id]; let t = falta ? (falta.dice?.(q, this) || `No pasa por ${falta.n.toLowerCase()}`) : F.exige(this); if (F.consejo && this.n >= 3) t = F.consejo(this, falta) || t; this.D.guia(t); this.fase = 'mesa'; this.pintar();
  }
  paso(dt, tt) {
    const F = this.def; this.t += dt; if (this.fase === 'vuelo') {
      const a = this.a; this.acel = F.acel ? F.acel(a, this.tv, this) : 1; let s = Math.min(.1, dt) * this.acel + this.resto, n = 0; while (s >= PASO && n++ < 4200) {
        s -= PASO; this.tv += PASO; const antes = a.enSuelo; a.mando.cabeceo = this.auto ? this.auto(a, this.tv, this) : this.dedo || this.tk * .8 || 0; a.mando.acelerador = F.gas ? F.gas(a, this.tv, this.v, this) : 1; F.cada?.(a, this.tv, this); a.paso(PASO); a.eventos.length = 0; if (antes && !a.enSuelo && !this.x.d) { this.x.d = 1; this.mirar(a, this.tv, 'despegue'); } this.mirar(a, this.tv);
        const u = this.P.at(-1); const ex = this.eje(a, this.tv); if (Math.abs(ex - u[0]) > F.fino || Math.abs(a.y - u[1]) > (F.finoY ?? F.fino * .4)) this.P.push([ex, a.y, this.tv]); if (a.estrellado || F.fin(a, this.tv, this)) { this.acabar(); break; }
      } this.resto = s;
    } this.dibujar();
  }
  sonido() { const q = this.k.son; q.quieto(); if (!q.listo) return; const v = this.fase === 'vuelo'; q.chorro(0); q.a(q.viento.g.gain, v ? .05 : .012, .1); q.a(q.viento.fl.frequency, v ? 2600 + Math.sin(this.t * 31) * 500 : 300, .05); } // el lápiz raspando
  dibujar() {
    const F = this.def, l = this.l, c = l.limpiar('#3a2a1a'), w = l.w, hh = l.h; mesa(c, w, hh); const x0 = 8, y0 = 6, W = w - 16, Hh = hh - 12; hojaEn(c, x0, y0, W, Hh, { rayas: 22, margen: 0 }); c.save(); c.beginPath(); c.rect(x0, y0, W, Hh); c.clip();
    const V = typeof F.vista === 'function' ? F.vista(this) : F.vista, mx = 20, mt = 46, mb = V.mb ?? 74, X = this.X = (x) => x0 + mx + (x - V.x0) / (V.x1 - V.x0) * (W - 2 * mx), Y = this.Y = (y) => y0 + mt + (V.y1 - y) / (V.y1 - V.y0) * (Hh - mt - mb); this.esc = [X(1) - X(0), Y(0) - Y(1)];
    // El suelo, en tinta
    const S = F.suelo || sueloMundo, N = 120, G = []; for (let i = 0; i <= N; i++) { const x = V.x0 + (V.x1 - V.x0) * (i / N * 1.1 - .05); G.push([x, Math.max(-9, S(x))]); } c.fillStyle = '#1d2f5512'; c.beginPath(); c.moveTo(X(G[0][0]), y0 + Hh); for (const g of G) c.lineTo(X(g[0]), Y(g[1])); c.lineTo(X(G.at(-1)[0]), y0 + Hh); c.fill(); trazo(c, G, X, Y, TINTA, 1.6, 1); c.strokeStyle = '#1d2f5555'; c.lineWidth = 1; for (let i = 2; i < N; i += 3) { const x = X(G[i][0]), y = Y(G[i][1]); c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x - 6, y + 11); c.stroke(); }
    F.dibujo?.(c, X, Y, this, w, hh);
    // Lo que dice el Acta, en azul
    if (F.acta) { c.setLineDash([]); trazo(c, F.acta, X, Y, '#2f5fc0', 2.4, .4); const q = F.acta[F.rotulo ?? Math.floor(F.acta.length * .6)]; c.fillStyle = '#2f5fc0'; c.font = '20px Letra2'; c.textAlign = 'right'; c.fillText('Acta', X(q[0]) - 10, Y(q[1]) - 8); }
    for (const p of this.viejas) trazo(c, p, X, Y, '#55555a40', 1.8, .9); trazo(c, this.P, X, Y, '#3a3a3ee0', 2.6, .9);
    // Las pruebas
    for (const m of F.marcas) { if (m.oculta) continue; const px = m.px !== undefined ? X(m.px) : X(m.x ?? V.x0), py = Y(m.py ?? m.y ?? Math.max(-9, S(m.x))), ya = this.ok[m.id]; c.strokeStyle = ya ? '#2d6b34' : ROJO; c.lineWidth = 2.2; c.beginPath(); c.ellipse(px, py, 13, 12, .3, .2, 6.7); c.stroke(); if (ya) { c.beginPath(); c.moveTo(px - 5, py); c.lineTo(px - 1, py + 5); c.lineTo(px + 8, py - 8); c.stroke(); } c.fillStyle = ya ? '#2d6b34' : ROJO; c.font = `${hh < 350 ? 17 : 19}px Letra2`; const izq = m.izq ?? px > w * .72; c.textAlign = izq ? 'right' : 'left'; const L = [].concat(m.n2 || m.n); L.forEach((t, i) => c.fillText(t, px + (izq ? -18 : 18) + (m.ox || 0), py + (m.oy || 0) - 8 + i * 18)); }
    if (this.fase === 'vuelo') { const a = this.a, px = X(this.eje(a, this.tv)), py = Y(a.y), s = F.eje ? 1 : Math.sign(a.vx) || 1, sx = this.esc[0], sy = this.esc[1], an = F.eje ? -a.gama * .8 : a.enSuelo ? 0 : Math.atan2(-a.vy * sy, Math.abs(a.vx) * sx); c.save(); c.translate(px, py - (a.enSuelo ? 5 : 0)); c.scale(s, 1); c.rotate(an); c.scale(.9, .9); c.fillStyle = TINTA; c.beginPath(); (SIL[F.silueta] || SIL.tero)(c); c.fill(); c.restore(); }
    F.encima?.(c, X, Y, this, w, hh); c.restore();
    c.textAlign = 'left'; c.fillStyle = TINTA; c.font = '20px Letra1'; c.fillText(F.titulo || '', x0 + 16, y0 + 30); if (this.fase === 'vuelo' && F.reloj) { c.textAlign = 'right'; c.font = '22px Letra2'; c.fillStyle = LAPIZ; c.fillText(F.reloj(this.a, this.tv, this) + (this.acel > 1.5 ? `   ×${Math.round(this.acel)}` : ''), w - 150, y0 + 30); }
  }
}
export const reconstruir = (H, def) => H.escena(new Mesa(H, def));

// ————— La hoja clavada en la pared —————
// n: cuál se tacha ahora (0: solo leerla). Se tacha con el dedo, de punta a punta
export function pared(H, n, guion) {
  let R = { x: 0, y: 0, w: 1, h: 1 }, fil = [], P = [], listo = false, ok;
  const dibuja = (c, w, hh) => {
    mesa(c, w, hh); const W = Math.min(660, w * .86), Hp = hh - 20, x = (w - W) / 2, y = 10; R = { x, y, w: W, h: Hp }; hojaEn(c, x, y, W, Hp, { color: '#ece0bd' }); c.fillStyle = '#2b2720'; c.textAlign = 'center'; const e = Math.min(1, Hp / 390); c.font = `${22 * e}px Plantilla`; c.fillText('ACTA 51/17', w / 2, y + 32 * e); c.font = `${14 * e}px Maquina`; c.fillText('La comisión investigadora concluye:', w / 2, y + 55 * e); c.textAlign = 'left'; c.font = `${17.5 * e}px Maquina`; fil = ACTA.map((t, i) => { const yy = y + (88 + i * 35) * e; c.fillText(`${i + 1}. ${t}`, x + 26, yy); return { y: yy - 6 * e, x0: x + 24, x1: x + 26 + c.measureText(`${i + 1}. ${t}`).width }; });
    const f = y + 318 * e; c.strokeStyle = '#20305a'; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const fx = x + 26 + i * (W - 52) / 6; c.strokeStyle = '#2b272088'; c.beginPath(); c.moveTo(fx, f + 12 * e); c.lineTo(fx + (W - 52) / 6 - 12, f + 12 * e); c.stroke(); if (i < 5) { c.strokeStyle = '#20305a'; c.beginPath(); for (let u = 0; u <= 26; u++) c.lineTo(fx + 4 + u * (W / 6 - 34) / 26, f + Math.sin(u * (1.1 + i * .23) + i) * (9 - u * .2) * e); c.stroke(); } } c.font = `${11.5 * e}px Maquina`; c.fillStyle = '#2b2720'; c.fillText('A. Quiroga, mec.', x + 26 + 5 * (W - 52) / 6, f + 27 * e);
    c.strokeStyle = ROJO; c.lineCap = 'round'; const raya = (Q) => { c.lineWidth = 4.2; c.globalAlpha = .82; c.beginPath(); Q.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); c.globalAlpha = 1; }; for (const q of H.est.tachadas) if (q !== n) { const g = fil[q - 1]; raya(Array.from({ length: 14 }, (_, i) => [g.x0 + (g.x1 - g.x0) * i / 13, g.y + (azarFijo(q * 20 + i) - .5) * 7])); } if (P.length) raya(P);
    if (n && !P.length) { const g = fil[n - 1], u = (Date.now() / 1400) % 1; c.globalAlpha = .5 * (1 - u); c.lineWidth = 4; c.beginPath(); c.moveTo(g.x0, g.y); c.lineTo(g.x0 + (g.x1 - g.x0) * u, g.y); c.stroke(); c.globalAlpha = 1; }
  };
  const def = enPapel(H, { paso: (c, w, hh) => dibuja(c, w, hh), abajo: (p) => { if (n && !listo && Math.abs(p.y - fil[n - 1].y) < 30) P = [[p.x, p.y]]; }, mueve: (p) => { if (listo || !P.length) return; const g = fil[n - 1]; P.push([p.x, g.y + lim(p.y - g.y, -13, 13)]); if (P.length % 5 === 0) H.k.son.rafaga(.06, 'bandpass', 3000, 2300, .07, 0, 0, 2); }, arriba: () => { if (listo || !P.length) return; const g = fil[n - 1], xs = P.map((q) => q[0]); if (Math.max(...xs) - Math.min(...xs) > (g.x1 - g.x0) * .55) { listo = true; H.tachar(n); H.k.son.sello(); ok?.(); } else P = []; },
    guion: async (D, S) => { document.querySelector('#escena .guia')?.classList.add('bajo'); if (n) { D.guia('Tachala'); await new Promise((r) => { ok = r; if (listo) r(); }); D.guia(''); } await guion?.(D, S); if (!guion) await D.espera(1.4); return true; }, alSaltar: () => { if (n) H.tachar(n); H.D.fin(null); } }); return H.escena(def);
}
