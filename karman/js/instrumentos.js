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
  constructor(datos) {
    const K = 3.6, V = datos.velocidades; this.d = datos; this.cont = $('#relojes');
    this.eV = escala([[0, 0], [100, 22], [400, 205], [850, 325]]); let s = fondo;
    s += arco(this.eV(165), this.eV(datos.vFlaps[1] * K), 45.5, CREMA, 2.4) + arco(this.eV(180), this.eV(700), 42.2, '#7cb350', 2.8) + arco(this.eV(700), this.eV(datos.vne * K), 42.2, '#f0b23a', 2.8) + raya(this.eV(datos.vne * K), 36, 48, '#cf2e1b', 3);
    for (let v = 50; v <= 850; v += v < 400 ? 25 : 50) s += raya(this.eV(v), v % 100 ? 38 : 35.5, 41, CREMA, v % 100 ? 0.8 : 1.6); for (const v of [100, 200, 300, 400, 600, 800]) s += num(this.eV(v), 27.5, v / 100, 11.5);
    { const a = this.eV(V.aproximacion * K); s += `<path d="M${pt(a - 7, 49).join(' ')}L${pt(a, 41).join(' ')}L${pt(a + 7, 49).join(' ')}z" fill="#8fd0ee" stroke="none"/>`; }
    this.vel = this.reloj('Velocidad en kilómetros por hora', s, 'km/h');
    s = fondo; for (let i = 0; i < 50; i++) s += raya(i * 7.2, i % 5 ? 43 : 39, 46, CREMA, i % 5 ? 0.7 : 1.7); for (let i = 0; i < 10; i++) s += num(i * 36, 32, i, 11.5); this.alt = this.reloj('Altura en metros', s, 'm'); this.alt.k = document.createElement('div'); this.alt.k.className = 'aguja'; this.alt.k.innerHTML = aguja(22, 3.6); this.alt.o.insertBefore(this.alt.k, this.alt.a);
    this.eS = escala([[-30, -150], [-10, -100], [-5, -62], [0, 0], [5, 62], [10, 100], [30, 150]].map(([a, b]) => [a, b - 90])); s = fondo; for (const v of [-30, -20, -10, -5, -3, 0, 3, 5, 10, 20, 30]) s += raya(this.eS(v), 38, 45, CREMA, v % 5 ? 1 : 2); for (const v of [-10, -5, 5, 10]) s += num(this.eS(v), 28, Math.abs(v), 12); s += num(-90, 30, 0, 12); s += arco(this.eS(-4), this.eS(-2), 46, '#8fd0ee', 3);
    this.sube = this.reloj('Metros por segundo que subís o bajás', s, 'm/s', true);
    s = fondo + arco(-140, -20, 41, '#3b433b', 5) + arco(-140, -112, 41, '#cf2e1b', 5) + arco(20, 112, 41, '#3b433b', 5) + arco(20, 38, 41, '#cf2e1b', 5) + raya(-140, 36, 46, CREMA, 1.5) + raya(-20, 36, 46, CREMA, 1.5) + `<text x="21" y="78" font-size="10" fill="${CREMA}" stroke="none" font-family="B612">Nafta</text><text x="53" y="78" font-size="10" fill="${CREMA}" stroke="none" font-family="B612">Temp</text>`;
    this.motor = this.reloj('Nafta y temperatura', s, 'G', true); this.motor.o.classList.add('motor'); this.motor.k = document.createElement('div'); this.motor.k.className = 'aguja'; this.motor.k.innerHTML = aguja(38, 2); this.motor.o.append(this.motor.k); this.motor.a.innerHTML = aguja(38, 2); this.motor.t.parentNode.style.top = '22%';
    this.perfil = $('#perfil').getContext('2d'); this.t = 0;
  }
  reloj(nombre, svg, unidad, chico) {
    const o = document.createElement('div'); o.className = 'reloj' + (chico ? ' chico' : ''); o.setAttribute('role', 'img'); o.setAttribute('aria-label', nombre); o.innerHTML = `<svg viewBox="0 0 100 100">${svg}</svg><div class="aguja">${aguja()}</div><p><output></output><i>${unidad}</i></p>`;
    this.cont.append(o); return { o, a: o.querySelector('.aguja'), t: o.querySelector('output') };
  }
  giro(el, a) { const v = a.toFixed(1); if (el._g !== v) { el._g = v; el.style.transform = `rotate(${v}deg)`; } }
  texto(el, t) { if (el._t !== t) { el._t = t; el.textContent = t; } }
  actualizar(a, dt, objetivo) {
    const v = Math.max(0, a.ias * 3.6), h = Math.max(0, a.alturaRuedas), k = 1 - Math.exp(-6 * dt); this.vs = (this.vs || 0) + (a.vy - (this.vs || 0)) * k; this.gs = (this.gs ?? 1) + ((a.nz ?? 1) - (this.gs ?? 1)) * k;
    this.giro(this.vel.a, this.eV(v)); this.giro(this.alt.a, (h % 1000) * 0.36); this.giro(this.alt.k, h * 0.036); this.giro(this.sube.a, this.eS(this.vs));
    this.giro(this.motor.k, -140 + 120 * a.combustible / this.d.capacidadCombustible); this.giro(this.motor.a, 140 - 120 * lim((a.temperatura - 60) / 70, 0, 1));
    this.t += dt; if (this.t < 0.1) return; this.t = 0;
    this.texto(this.vel.t, String(Math.round(v))); this.texto(this.alt.t, String(h < 100 ? Math.round(h) : Math.round(h / 10) * 10)); if (Math.abs(this.vs) < 0.05) this.vs = 0; this.texto(this.sube.t, (this.vs > 0.05 ? '+' : '') + this.vs.toFixed(this.vs > 9.95 || this.vs < -9.95 ? 0 : 1).replace('-', '−').replace('.', ',')); this.texto(this.motor.t, this.gs.toFixed(1).replace('-', '−').replace('.', ',') );
    this.dibujarPerfil(a, objetivo);
  }
  // Mapa de costado: el terreno, las pistas, la senda de 3° y vos
  dibujarPerfil(a, ob) {
    const c = this.perfil, W = 640, H = 104, dir = Math.sign(a.vx) || a.sentido || 1; let x0, x1; const px = a.x;
    const lejos = ob ? Math.abs((ob.x0 + ob.x1) / 2 - px) : 0, ancho = lim(ob ? lejos * 1.35 + 2600 : 16000, 5200, 34000), haciaPista = ob ? Math.sign((ob.x0 + ob.x1) / 2 - px) || dir : dir; const cx = px + (ob && lejos > 1500 ? haciaPista : dir * 0.5) * ancho * 0.36; this.ax = this.ax === undefined || Math.abs(this.ax - cx) > 40000 ? cx : this.ax + (cx - this.ax) * 0.2; this.aw = (this.aw || ancho) + (ancho - (this.aw || ancho)) * 0.2; x0 = this.ax - this.aw / 2; x1 = this.ax + this.aw / 2;
    const alto = lim(Math.max(420, a.y * 1.25), 420, 13000); this.ah = (this.ah || alto) + (alto - (this.ah || alto)) * 0.2; const X = (x) => (x - x0) / (x1 - x0) * W, Y = (y) => H - 14 - Math.max(-10, y) / this.ah * (H - 26);
    c.clearRect(0, 0, W, H); c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 64; i++) c.lineTo(i * 10, Y(Math.max(AGUA, suelo(x0 + (x1 - x0) * i / 64)))); c.lineTo(W, H); c.fillStyle = '#6b7640'; c.fill();
    for (const p of PISTAS) { c.fillStyle = '#f1e9d3'; c.fillRect(X(p.x0), Y(0) - 2, Math.max(8, X(p.x1) - X(p.x0)), 6); }
    if (ob) { const s = px < (ob.x0 + ob.x1) / 2 ? 1 : -1, u = s > 0 ? ob.x0 + 300 : ob.x1 - 300, L = 9000; c.setLineDash([9, 8]); c.strokeStyle = '#8fd0ee'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(u), Y(0)); c.lineTo(X(u - s * L), Y(L * 0.0524)); c.stroke(); c.setLineDash([]); }
    c.save(); c.translate(lim(X(px), 14, W - 14), lim(Y(a.y), 12, H - 14)); c.scale(dir, 1); c.rotate(-Math.atan2(a.vy, Math.max(5, Math.abs(a.vx)))); c.beginPath(); c.moveTo(15, 0); c.lineTo(-11, -9); c.lineTo(-6, 0); c.lineTo(-11, 9); c.closePath(); c.fillStyle = '#ff5b40'; c.strokeStyle = '#121817'; c.lineWidth = 2; c.stroke(); c.fill(); c.restore();
    c.font = '700 21px B612, sans-serif'; c.fillStyle = '#f1e9d3'; if (ob) { const d = px < ob.x0 ? ob.x0 - px : px > ob.x1 ? px - ob.x1 : 0; const izq = X(px) > W / 2; c.textAlign = izq ? 'left' : 'right'; c.fillText(d > 0 ? `${ob.nombre} a ${(d / 1000).toFixed(1).replace('.', ',')} km` : ob.nombre, izq ? 12 : W - 12, 24); }
  }
}
