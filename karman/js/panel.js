// El tablero de los cohetes: los mismos relojes, palancas y colores que los aviones, dibujados sobre la imagen.
import { h, lim } from './util.js';
export const TINTA = { claro: '#f4f6f3', gris: '#a9b7bd', panel: 'rgba(17,27,34,.80)', cara: 'rgba(14,22,28,.86)', amar: '#ffc21a', rojo: '#e2402f', verde: '#86c561', cielo: '#8ecdf0', negro: '#10181d' };
const C = TINTA, DESDE = Math.PI * 0.75, ARCO = Math.PI * 1.5;
export const escalaLog = (v, tope) => Math.log10(1 + Math.max(0, v)) / Math.log10(1 + tope);

export class Mandos {
  // Motor a la izquierda y palanca a la derecha, iguales a los de los aviones
  constructor(cont, { motor = true, palanca = true } = {}) {
    this.m = h('div', { class: 'motor', 'aria-hidden': 'true' }, h('i', {}), h('b', {}, '0')); this.mk = h('span', { class: 'marca' }); this.m.append(this.mk); this.p = h('div', { class: 'palanca', 'aria-hidden': 'true' }, h('i', {})); this.bola = this.p.firstElementChild; this.v = { x: 0, y: 0 }; this.toca = null; cont.append(this.m, this.p); this.motor(motor); this.p.hidden = !palanca;
  }
  motor(si) { if (this.m.hidden === !si) return; this.m.hidden = !si; }
  casa(w, H) { this.w = w; this.H = H; if (!this.toca) this.ir(w - 98, H - 92); }
  ir(x, y) { this.cx = x; this.cy = y; this.p.style.transform = `translate(${x}px,${y}px)`; }
  abajo(p) { this.toca = true; this.p.classList.add('viva'); this.ir(lim(p.x, this.w * 0.5, this.w - 60), lim(p.y, 60, this.H - 60)); this.mover(p); }
  mover(p) { const dx = (p.x - this.cx) / 52, dy = (this.cy - p.y) / 52, l = Math.max(1, Math.hypot(dx, dy)); this.v = { x: dx / l, y: dy / l }; }
  arriba() { this.toca = null; this.v = { x: 0, y: 0 }; this.p.classList.remove('viva'); this.ir(this.w - 98, this.H - 92); }
  pintar(gas, marca, viva) {
    this.bola.style.transform = `translate(${(this.v.x * 52).toFixed(1)}px,${(-this.v.y * 52).toFixed(1)}px)`; const g = gas.toFixed(3); if (g !== this._g) { this._g = g; this.m.style.setProperty('--p', g); this.m.querySelector('b').textContent = Math.round(gas * 100); } this.m.classList.toggle('viva', !!viva); const k = marca === undefined || marca === null ? '' : lim(marca, 0, 1).toFixed(2); if (k !== this._k) { this._k = k; this.mk.hidden = k === ''; if (k !== '') this.mk.style.setProperty('--m', k); }
  }
}
export const radio = (w, H) => lim(Math.min(H * 0.1, (w - 420) / 9.2), 26, 40);
const txt = (X, t, x, y, f, col = C.claro, al = 'center') => { X.font = f; X.fillStyle = col; X.textAlign = al; X.textBaseline = 'alphabetic'; X.fillText(t, x, y); };
export { txt };
// L: [{ n: nombre, v: texto, f: 0 a 1, col, zonas: [[desde, hasta, color]], m: marca }]. barra: { f, col, n, v }
export function relojes(X, w, H, L, barra) {
  const R = radio(w, H), n = L.length, x0 = w / 2 - n * (R * 2 + 5) / 2 + 2.5, y = H - R - 7;
  L.forEach((d, i) => {
    const x = x0 + R + i * (R * 2 + 5); X.beginPath(); X.arc(x, y, R, 0, 7); X.fillStyle = C.cara; X.fill(); X.lineWidth = 1.5; X.strokeStyle = 'rgba(244,246,243,.30)'; X.stroke();
    X.strokeStyle = 'rgba(244,246,243,.55)'; X.lineWidth = 1.3; X.beginPath(); for (let k = 0; k <= 10; k++) { const a = DESDE + ARCO * k / 10, l = k % 5 ? 4 : 7; X.moveTo(x + Math.cos(a) * (R - 2.5), y + Math.sin(a) * (R - 2.5)); X.lineTo(x + Math.cos(a) * (R - 2.5 - l), y + Math.sin(a) * (R - 2.5 - l)); } X.stroke();
    for (const [a, b, col] of d.zonas || []) { X.beginPath(); X.arc(x, y, R - 3.5, DESDE + ARCO * lim(a, 0, 1), DESDE + ARCO * lim(b, 0, 1)); X.strokeStyle = col; X.lineWidth = 3; X.stroke(); }
    const aguja = (f, l, g, col) => { const a = DESDE + ARCO * lim(f, 0, 1), ct = Math.cos(a), st = Math.sin(a); X.beginPath(); X.moveTo(x - st * g, y + ct * g); X.lineTo(x + ct * l, y + st * l); X.lineTo(x + st * g, y - ct * g); X.fillStyle = col; X.fill(); }; if (d.m !== undefined) aguja(d.m, R * 0.78, 1.4, C.amar); aguja(d.f, R * 0.78, 2.3, d.col || C.claro); X.beginPath(); X.arc(x, y, 3, 0, 7); X.fillStyle = C.claro; X.fill();
    const f = Math.min(R * 0.42, R * 1.36 / Math.max(3.4, d.v.length * 0.66)); X.fillStyle = 'rgba(14,22,28,.78)'; X.beginPath(); X.roundRect(x - R * 0.72, y + R * 0.14, R * 1.44, R * 0.80, 5); X.fill(); txt(X, d.v, x, y + R * 0.52, `700 ${f.toFixed(1)}px B612`, d.col || C.claro); txt(X, d.n, x, y + R * 0.84, `600 ${(R * 0.28).toFixed(1)}px Sofia`, C.gris);
  });
  if (barra) { const L2 = n * (R * 2 + 5) - 5, yy = H - R * 2 - 17; X.fillStyle = 'rgba(14,22,28,.7)'; X.beginPath(); X.roundRect(x0, yy, L2, 5, 2.5); X.fill(); X.fillStyle = barra.col || (barra.f < 0.12 ? C.rojo : C.amar); X.beginPath(); X.roundRect(x0, yy, Math.max(5, L2 * lim(barra.f, 0, 1)), 5, 2.5); X.fill(); if (barra.v) { X.shadowColor = 'rgba(0,0,0,.8)'; X.shadowBlur = 4; txt(X, barra.v, x0 + L2, yy - 5, '700 12px B612', C.claro, 'right'); txt(X, barra.n, x0, yy - 5, '600 13px Sofia', C.claro, 'left'); X.shadowBlur = 0; } }
}
// El anillo alrededor de la nave: a dónde apunta (blanco), a dónde va (verde) y a dónde conviene (amarillo)
export function anillo(X, cx, cy, r, { apunta, va, conviene, pide }) {
  const P = (a, q) => [cx + Math.sin(a) * q, cy - Math.cos(a) * q]; X.strokeStyle = 'rgba(244,246,243,.26)'; X.lineWidth = 1.5; X.beginPath(); X.arc(cx, cy, r, 0, 7); X.stroke();
  const tri = (a, col, s) => { const [px, py] = P(a, r), qx = Math.sin(a), qy = -Math.cos(a); X.fillStyle = col; X.beginPath(); X.moveTo(px + qx * s, py + qy * s); X.lineTo(px - qy * s * 0.7 - qx * s * 0.5, py + qx * s * 0.7 - qy * s * 0.5); X.lineTo(px + qy * s * 0.7 - qx * s * 0.5, py - qx * s * 0.7 - qy * s * 0.5); X.fill(); };
  if (conviene !== null && conviene !== undefined) { const [ax, ay] = P(conviene, r - 13), [zx, zy] = P(conviene, r + 17); X.strokeStyle = C.amar; X.lineWidth = 4; X.lineCap = 'round'; X.beginPath(); X.moveTo(ax, ay); X.lineTo(zx, zy); X.stroke(); X.lineCap = 'butt'; } if (va !== null && va !== undefined) { const [px, py] = P(va, r); X.strokeStyle = C.verde; X.lineWidth = 2.5; X.beginPath(); X.arc(px, py, 6, 0, 7); X.stroke(); } if (pide !== null && pide !== undefined) { const [px, py] = P(pide, r + 14); X.fillStyle = C.amar; X.beginPath(); X.arc(px, py, 3.5, 0, 7); X.fill(); } tri(apunta, C.claro, 9);
}
// Cuánto falta de costado para quedar justo arriba del blanco
export function desvio(X, cx, y, dx, listo = 7) {
  const L = 86, k = Math.sign(dx) * L * Math.min(1, Math.log10(1 + Math.abs(dx) / 4) / 2.2), col = Math.abs(dx) < listo ? C.verde : C.amar; X.fillStyle = 'rgba(14,22,28,.7)'; X.beginPath(); X.roundRect(cx - L - 10, y - 9, L * 2 + 20, 18, 9); X.fill(); X.strokeStyle = C.claro; X.lineWidth = 2; X.beginPath(); X.moveTo(cx, y - 7); X.lineTo(cx, y + 7); X.stroke(); X.fillStyle = col; X.beginPath(); X.arc(cx + k, y, 6, 0, 7); X.fill();
  txt(X, Math.abs(dx) < 1000 ? `${Math.round(Math.abs(dx))} m` : `${(Math.abs(dx) / 1000).toFixed(1).replace('.', ',')} km`, cx + (k > 0 ? -L * 0.55 : L * 0.55), y + 4, '700 11px B612');
}
// Los botones redondos de la izquierda y los de arriba. B: [{ id, t, f, act, sug, rojo }]
export function botonera(cont, B, son) {
  const clave = B.map((x) => x.id + x.t + x.act + x.sug).join(); if (cont._c === clave) return; cont._c = clave; cont._f = B; const ids = B.map((x) => x.id).join();
  if (cont._i !== ids) { cont._i = ids; cont.replaceChildren(...B.map((x, i) => { const o = h('button', {}); o.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); son.arrancar(); son.clic(); cont._f[i].f(); }); o.addEventListener('click', (ev) => { if (ev.detail === 0) cont._f[i].f(); }); return o; })); }
  [...cont.children].forEach((o, i) => { const x = B[i]; o.textContent = x.t; if (x.nom) o.setAttribute('aria-label', x.nom); o.className = (x.act ? 'activo ' : '') + (x.sug ? 'sugerido ' : '') + (x.rojo ? 'grande' : ''); });
}
