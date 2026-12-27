// Un avión reducido a un punto con peso, motor, aire y ala. Sirve para dibujar vuelos que salen de la atmósfera.
import { atmosfera } from '../fisica/atmosfera.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
export class Linea {
  constructor(o) { Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, seco: 2532, comb: 3220, F: 59000, I: 262, S: 14.2, giro: Math.PI / 2, corta: 1e9, gMax: 7, viento: null }, o); this.t = 0; this.mando = {}; this.eventos = []; this.enSuelo = this.estrellado = false; this.aire = { rho: 0, p: 0, a: 300 }; this.G = 0; }
  get gama() { return Math.atan2(this.vy, Math.abs(this.vx)); }
  get va() { return Math.hypot(this.vx, this.vy); }
  get motor() { return this.comb > 0 && this.t < this.corta; }
  paso(dt) {
    const A = atmosfera(Math.min(86000, Math.max(0, this.y)), this.aire), rho = this.aire.rho * (this.y > 86000 ? Math.exp(-(this.y - 86000) / 6500) : 1), W = this.viento ? this.viento(this.y) : 0, rx = this.vx - W, v = Math.max(1, Math.hypot(rx, this.vy)), m = this.seco + this.comb, q = .5 * rho * v * v, M = v / 300; this.t += dt;
    const cl = lim((this.mando.cabeceo || 0) * 1, -1, 1), L = lim(q * this.S * cl, -this.gMax * 9.8 * m, this.gMax * 9.8 * m), cd = .02 + (M > .95 ? .035 / Math.sqrt(Math.max(1, M)) : 0) + .16 * (L / Math.max(1, q * this.S)) ** 2, D = q * this.S * cd; let ax = -D * rx / v / m, ay = -9.8 * (6371e3 / (6371e3 + this.y)) ** 2 - D * this.vy / v / m; const s = rx < 0 ? -1 : 1;
    ax -= s * L / m * this.vy / v; ay += s * L / m * rx / v; this.G = Math.abs(L / m / 9.8); if (this.motor) { ax += this.F / m * Math.cos(this.giro); ay += this.F / m * Math.sin(this.giro); this.comb = Math.max(0, this.comb - this.F / (this.I * 9.80665) * dt); } this.vx += ax * dt; this.vy += ay * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.y < 0) this.estrellado = true; return A;
  }
}
// Lo que se suelta: cae solo
export function cae(q, dt, cda = 2.6, kg = 190) { const A = {}; atmosfera(Math.min(86000, Math.max(0, q.y)), A); const rho = A.rho * (q.y > 86000 ? Math.exp(-(q.y - 86000) / 6500) : 1), v = Math.hypot(q.vx, q.vy), k = Math.min(.9 / dt, .5 * rho * cda * v / kg); q.vx -= q.vx * k * dt; q.vy -= (9.8 + q.vy * k) * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.y > 0; }
