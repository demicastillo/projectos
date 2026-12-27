// Relojes de cabina: la esfera se dibuja una vez y después solo giran las agujas.
import { PISTAS, suelo, AGUA } from './mundo/relieve.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), $ = (s) => document.querySelector(s), CREMA = '#f1e9d3';
const escala = (T) => (v) => { for (let i = 1; i < T.length; i++) if (v <= T[i][0] || i === T.length - 1) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * lim((v - a[0]) / (b[0] - a[0]), 0, 1); } };
const pt = (a, r) => { const t = (a - 90) * Math.PI / 180; return [(50 + Math.cos(t) * r).toFixed(2), (50 + Math.sin(t) * r).toFixed(2)]; };
const arco = (a, b, r, c, w) => { const [x, y] = pt(a, r), [u, v] = pt(b, r); return `<path d="M${x} ${y}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${u} ${v}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="butt"/>`; };
const raya = (a, r0, r1, c, w) => { const [x, y] = pt(a, r0), [u, v] = pt(a, r1); return `<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="butt"/>`; };
const num = (a, r, t, s = 10) => { const [x, y] = pt(a, r); return `<text x="${x}" y="${+y + s * 0.35}" font-size="${s}" text-anchor="middle" fill="${CREMA}" stroke="none" font-family="B612,sans-serif">${t}</text>`; };
const fondo = '<circle cx="50" cy="50" r="49" fill="#121817" fill-opacity=".9" stroke="#3b433b" stroke-width="2"/>';
const aguja = (l = 37, w = 2.6, c = CREMA) => `<svg viewBox="0 0 100 100"><path d="M${50 - w} 58L${50 - w * 0.35} ${50 - l}h${w * 0.7}L${50 + w} 58z" fill="${c}" stroke="none"/><circle cx="50" cy="50" r="5" fill="#2a312c" stroke="${c}" stroke-width="1.2"/></svg>`;

export class Instrumentos {
  constructor(datos) { this.cont = $('#relojes'); this.lienzo = $('#perfil'); this.perfil = this.lienzo.getContext('2d'); this.t = 0; this.x = {}; for (const [k, sel] of [['sube', '#x-sube'], ['nafta', '#x-nafta'], ['g', '#x-g']]) this.x[k] = $(sel); this.poner(datos); this.medir(); }
  // Cada avión trae su propia esfera: el verde, el amarillo y el rojo salen de su ficha
  poner(datos) {
    if (this.d === datos) return; const K = 3.6, V = datos.velocidades; this.d = datos; this.cont.replaceChildren(); const vne = datos.vne * K, perd = (V.perdida || V.aproximacion * 0.78) * K, tope = Math.ceil(vne * 1.12 / 50) * 50, medio = perd * 2.4;
    this.eV = escala([[0, 0], [perd * 0.6, 24], [medio, 200], [tope, 325]]); let s = fondo; const gv = Math.max(perd * 1.08, V.umbral * K * 0.98), conFlaps = datos.vFlaps[1] < 98;
    if (conFlaps) s += arco(this.eV(perd * 0.95), this.eV(datos.vFlaps[1] * K), 45.5, CREMA, 2.4); s += arco(this.eV(gv), this.eV(vne * 0.86), 42.2, '#7cb350', 2.8) + arco(this.eV(vne * 0.86), this.eV(vne), 42.2, '#f0b23a', 2.8) + raya(this.eV(vne), 36, 48, '#cf2e1b', 3);
    const m = tope < 260 ? 20 : tope < 560 ? 50 : 100, chica = m / (m === 20 ? 2 : 4); let ult = -99; for (let v = chica; v <= tope; v += chica) s += raya(this.eV(v), v % m ? 38 : 35.5, 41, CREMA, v % m ? 0.7 : 1.6); for (let v = m; v <= tope; v += m) if (this.eV(v) - ult > (v > 990 ? 38 : 28)) { ult = this.eV(v); s += num(ult, 27, v, 9.5); }
    { const a = this.eV(V.aproximacion * K); s += `<path d="M${pt(a - 7, 49).join(' ')}L${pt(a, 41).join(' ')}L${pt(a + 7, 49).join(' ')}z" fill="#8fd0ee" stroke="none"/>`; }
    this.vel = this.reloj('Velocidad en kilómetros por hora', s, 'km/h');
    s = fondo; for (let i = 0; i < 50; i++) s += raya(i * 7.2, i % 5 ? 43 : 39, 46, CREMA, i % 5 ? 0.7 : 1.7); for (let i = 0; i < 10; i++) s += num(i * 36, 32, i, 11.5); this.alt = this.reloj('Altura en metros', s, 'm'); this.alt.k = document.createElement('div'); this.alt.k.className = 'aguja'; this.alt.k.innerHTML = aguja(22, 3.6); this.alt.o.insertBefore(this.alt.k, this.alt.a);
    // Los cuatro chicos: cuánto subo, las G, nafta y temperatura
    const par = document.createElement('div'); par.className = 'par'; this.cont.append(par); this.eS = escala([[-20, -150], [-5, -80], [0, 0], [5, 80], [20, 150], [60, 172]]); this.eG = escala([[-3, -120], [1, 0], [7, 120], [10, 160]]); this.eN = escala([[0, -120], [1, 120]]); this.eT = escala([[60, -120], [130, 120]]);
    s = fondo; for (const v of [-20, -10, -5, 0, 5, 10, 20]) s += raya(this.eS(v) - 90, 36, 45, CREMA, 2.4); s += num(-90, 26, '0', 16); this.sub = this.reloj('Cuánto sube o baja', s, 'm/s', par);
    s = fondo + arco(this.eG(datos.gLimite), this.eG(datos.gUltimo), 43, '#cf2e1b', 5) + arco(this.eG(-3), this.eG(-1.5), 43, '#cf2e1b', 5); for (const v of [-3, 1, 3, 5, 7]) s += raya(this.eG(v), 36, 45, CREMA, 2.4); this.ge = this.reloj('Fuerza G', s, 'G', par);
    s = fondo + arco(-120, -96, 43, '#cf2e1b', 5); for (const v of [0, .25, .5, .75, 1]) s += raya(this.eN(v), 35, 45, CREMA, 2.4); this.naf = this.reloj('Combustible', s, 'nafta', par);
    s = fondo + arco(this.eT(75), this.eT(112), 43, '#7cb350', 5) + arco(this.eT(114), this.eT(130), 43, '#cf2e1b', 5); for (const v of [60, 80, 100, 120]) s += raya(this.eT(v), 35, 45, CREMA, 2.4); this.tem = this.reloj('Temperatura del motor', s, '°C', par); if (datos.tipoMotor === 'ninguno') this.naf.o.hidden = this.tem.o.hidden = true;
  }
  medir() { const l = this.lienzo, e = Math.min(3, devicePixelRatio || 1), w = l.offsetWidth || 300, h = l.offsetHeight || 40; this.pw = w; this.ph = h; l.width = Math.round(w * e); l.height = Math.round(h * e); this.pe = e; }
  reloj(nombre, svg, unidad, donde) { const chico = !!donde;
    const o = document.createElement('div'); o.className = 'reloj' + (chico ? ' chico' : ''); o.setAttribute('role', 'img'); o.setAttribute('aria-label', nombre); o.innerHTML = `<svg viewBox="0 0 100 100">${svg}</svg><div class="aguja">${aguja()}</div><p><output></output><i>${unidad}</i></p>`;
    (donde || this.cont).append(o); return { o, a: o.querySelector('.aguja'), t: o.querySelector('output') };
  }
  giro(el, a) { const v = a.toFixed(1); if (el._g !== v) { el._g = v; el.style.transform = `rotate(${v}deg)`; } }
  texto(el, t) { if (el._t !== t) { el._t = t; el.textContent = t; } }
  extra(k, t) { const e = this.x[k]; if (e.hidden !== !t) e.hidden = !t; if (t) this.texto(e, t); }
  actualizar(a, dt, objetivo) {
    const v = this.sinVel ? 0 : Math.max(0, a.ias * 3.6), h = Math.max(0, a.alturaRuedas), k = 1 - Math.exp(-6 * dt); this.vs = (this.vs || 0) + (a.vy - (this.vs || 0)) * k; this.gs = (this.gs ?? 1) + ((a.nz ?? 1) - (this.gs ?? 1)) * k;
    this.giro(this.vel.a, this.eV(v)); this.giro(this.alt.a, (h % 1000) * 0.36); this.giro(this.alt.k, h * 0.036);
    this.t += dt; if (this.t < 0.1) return; this.t = 0;
    this.texto(this.vel.t, this.sinVel ? '0' : String(Math.round(v))); this.texto(this.alt.t, String(h < 100 ? Math.round(h) : Math.round(h / 10) * 10));
    this.giro(this.sub.a, this.eS(this.vs) - 90); this.texto(this.sub.t, (this.vs > 0.05 ? '+' : this.vs < -0.05 ? '−' : '') + Math.abs(this.vs).toFixed(Math.abs(this.vs) < 9.95 ? 1 : 0).replace('.', ',')); this.giro(this.ge.a, this.eG(this.gs)); this.texto(this.ge.t, this.gs.toFixed(1).replace('-', '−').replace('.', ',')); { const n = this.d.capacidadCombustible ? a.combustible / this.d.capacidadCombustible : 0; this.giro(this.naf.a, this.eN(n)); this.texto(this.naf.t, this.d.capacidadCombustible ? Math.round(n * 100) + '%' : '—'); } this.giro(this.tem.a, this.eT(a.temperatura)); this.texto(this.tem.t, String(Math.round(a.temperatura)));
    // Lo demás aparece solo cuando importa: cuánto bajás cerca del piso, la nafta que falta, las G que aprietan
    const cerca = !a.enSuelo && this.vs < -0.4 && (h < 260 && a.mando.tren || h < -this.vs * 14); this.extra('sube', cerca ? `Bajás ${Math.abs(this.vs).toFixed(1).replace('.', ',')} m/s` : ''); this.x.sube.classList.toggle('grave', this.vs < -3.2 && h < 25);
    const n = this.d.capacidadCombustible && this.d.tipoMotor !== 'ninguno' ? a.combustible / this.d.capacidadCombustible : 1; this.extra('nafta', !this.sinAvisos && n < 0.12 ? `Nafta ${Math.round(n * 100)} %` : ''); this.x.nafta.classList.toggle('grave', n < 0.08); this.extra('g', Math.abs(this.gs - 1) > 4.2 ? `${this.gs.toFixed(1).replace('-', '−').replace('.', ',')} G` : ''); this.x.g.classList.toggle('grave', Math.abs(this.gs) > 6);
    this.dibujarPerfil(a, objetivo);
  }
  // Mapa de costado: el terreno, las pistas, la senda de 3° y vos
  dibujarPerfil(a, ob) {
    const c = this.perfil, W = this.pw * 2, H = this.ph * 2, dir = Math.sign(a.vx) || a.sentido || 1; let x0, x1; const px = a.x, marcas = this.marcas || [];
    const mx = !ob && this.meta?.x !== undefined ? this.meta.x : undefined, lejos = ob ? Math.abs((ob.x0 + ob.x1) / 2 - px) : mx !== undefined ? Math.abs(mx - px) : 0, ancho = lim(ob || mx !== undefined ? lejos * 1.35 + 2600 : 16000, 5200, 34000), haciaPista = ob ? Math.sign((ob.x0 + ob.x1) / 2 - px) || dir : dir; const cx = px + (ob && lejos > 1500 ? haciaPista : dir * 0.5) * ancho * 0.36; this.ax = this.ax === undefined || Math.abs(this.ax - cx) > 40000 ? cx : this.ax + (cx - this.ax) * 0.2; this.aw = (this.aw || ancho) + (ancho - (this.aw || ancho)) * 0.2; x0 = this.ax - this.aw / 2; x1 = this.ax + this.aw / 2;
    const alto = lim(Math.max(420, (a.y - (this.ab || 0)) * 1.25), 420, 90000); this.ah = (this.ah || alto) + (alto - (this.ah || alto)) * 0.2; let ab = 1e9; for (let i = 0; i <= 32; i++) ab = Math.min(ab, Math.max(AGUA, suelo(x0 + (x1 - x0) * i / 32))); this.ab = this.ab === undefined ? ab : this.ab + (ab - this.ab) * 0.2; const X = (x) => (x - x0) / (x1 - x0) * W, Y = (y) => H - 10 - Math.max(-10, y - this.ab) / this.ah * (H - 22);
    c.setTransform(this.pe / 2, 0, 0, this.pe / 2, 0, 0); c.clearRect(0, 0, W, H); c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 64; i++) c.lineTo(i * W / 64, Y(Math.max(AGUA, suelo(x0 + (x1 - x0) * i / 64)))); c.lineTo(W, H); c.fillStyle = '#6b7640'; c.fill();
    for (const p of PISTAS) { c.fillStyle = '#f1e9d3'; c.fillRect(X(p.x0), Y(p.h) - 2, Math.max(8, X(p.x1) - X(p.x0)), 6); }
    if (ob) { const s = px < (ob.x0 + ob.x1) / 2 ? 1 : -1, u = s > 0 ? ob.x0 + 300 : ob.x1 - 300, L = 9000, bh = ob.h || 0; c.setLineDash([9, 8]); c.strokeStyle = '#8fd0ee'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(u), Y(bh)); c.lineTo(X(u - s * L), Y(bh + L * 0.0524)); c.stroke(); c.setLineDash([]); }
    for (const m of marcas) { const x = X(m.x); if (x < 0 || x > W) continue; c.fillStyle = c.strokeStyle = m.c || '#ffd98a'; if (m.y0 !== undefined) { c.lineWidth = 4; c.beginPath(); c.moveTo(x, Y(m.y0)); c.lineTo(x, Y(m.y1)); c.stroke(); } else { const y = lim(Y(m.y ?? Math.max(AGUA, suelo(m.x))), 8, H - 6); c.beginPath(); c.arc(x, y - 4, 7, 0, 7); c.fill(); } }
    c.save(); c.translate(lim(X(px), 14, W - 14), lim(Y(a.y), 12, H - 14)); c.scale(dir, 1); c.rotate(-Math.atan2(a.vy, Math.max(5, Math.abs(a.vx)))); c.beginPath(); c.moveTo(15, 0); c.lineTo(-11, -9); c.lineTo(-6, 0); c.lineTo(-11, 9); c.closePath(); c.fillStyle = '#ff5b40'; c.strokeStyle = '#121817'; c.lineWidth = 2; c.stroke(); c.fill(); c.restore();
    c.font = '700 24px B612, sans-serif'; c.fillStyle = '#f1e9d3'; if (this.meta?.x !== undefined) ob = { x0: this.meta.x, x1: this.meta.x, nombre: this.meta.n || 'Marca' }; if (ob && !this.sinNombre) { const d = px < ob.x0 ? ob.x0 - px : px > ob.x1 ? px - ob.x1 : 0; const izq = X(px) > W / 2; c.textAlign = izq ? 'left' : 'right'; c.fillText(d > 0 ? `${ob.nombre} a ${(d / 1000).toFixed(1).replace('.', ',')} km` : ob.nombre, izq ? 12 : W - 12, 26); }
  }
}
