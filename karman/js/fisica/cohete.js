// Cohetes: etapas, órbita sobre un planeta redondo, presión del aire, calor de reentrada y aterrizaje con motores.
// Plano de dos dimensiones que pasa por el centro del planeta. El planeta no gira (se suma aparte lo que regala la rotación).
import { atmosfera } from './atmosfera.js';
export const RT = 6371e3, MU = 3.986004e14, G0 = 9.80665;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));

// Motores reales. F en newtons e impulso específico en segundos: al nivel del mar y en el vacío. minimo: hasta dónde se puede bajar
export const MOTORES = {
  merlin: { n: 'Merlin 1D', pais: 'Estados Unidos, 2013', Fm: 845e3, Fv: 914e3, Im: 282, Iv: 311, kg: 470, minimo: 0.4, llama: 'kerosen', enciende: 9, dens: 1030, d: 0.92, l: 2.4 },
  merlinv: { n: 'Merlin Vacuum', pais: 'Estados Unidos, 2013', Fm: 0, Fv: 981e3, Im: 90, Iv: 348, kg: 550, minimo: 0.4, llama: 'kerosen', enciende: 4, dens: 1030, d: 2.4, l: 3.6 },
  rutherford: { n: 'Rutherford', pais: 'Nueva Zelanda, 2017', Fm: 24.9e3, Fv: 25.8e3, Im: 311, Iv: 324, kg: 35, minimo: 0.5, llama: 'kerosen', enciende: 3, dens: 1030, d: 0.28, l: 0.7 },
  a4: { n: 'Motor de la A-4', pais: 'Alemania, 1944', Fm: 265e3, Fv: 294e3, Im: 203, Iv: 239, kg: 1120, minimo: 1, llama: 'alcohol', enciende: 1, dens: 990, d: 0.95, l: 1.9 },
  rd107: { n: 'RD-107', pais: 'Unión Soviética, 1957', Fm: 813e3, Fv: 1000e3, Im: 256, Iv: 313, kg: 1190, minimo: 0.7, llama: 'kerosen', enciende: 1, dens: 1020, d: 1.85, l: 2.6 },
  rl10: { n: 'RL10B-2', pais: 'Estados Unidos, 1998', Fm: 0, Fv: 110e3, Im: 90, Iv: 465, kg: 301, minimo: 0.3, llama: 'hidrogeno', enciende: 6, dens: 360, d: 2.1, l: 3.0 },
  raptor: { n: 'Raptor 2', pais: 'Estados Unidos, 2022', Fm: 2256e3, Fv: 2400e3, Im: 327, Iv: 350, kg: 1630, minimo: 0.4, llama: 'metano', enciende: 9, dens: 830, d: 1.3, l: 3.1 },
};
// Resistencia según la velocidad en números de Mach, para un cuerpo largo con punta
const CD = [[0, 0.24], [0.7, 0.24], [0.95, 0.38], [1.1, 0.52], [1.4, 0.48], [2, 0.36], [3, 0.27], [5, 0.21], [30, 0.19]], cdMach = (m) => { let i = 1; while (i < CD.length - 1 && CD[i][0] < m) i++; const [a, b] = CD[i - 1], [c, d] = CD[i]; return b + (d - b) * lim((m - a) / (c - a), 0, 1); };
const at = {};

// Una etapa: {motor|solido, n, seco, comb, d, l}. solido: {F, T, I} empuje, duración e impulso
export class Cohete {
  constructor(op) { this.op = op; this.etapas = op.etapas.map((e) => ({ ...e, quedan: e.comb, encendidos: 0, m: e.motor ? MOTORES[e.motor] : null })); this.carga = op.carga || 0; this.dCarga = op.dCarga || 1; this.X = op.x || 0; this.reiniciar(op); }
  reiniciar(o = {}) {
    const h = o.h || 0; this.ang = 0; this.r = RT + (o.piso || 0) + h; this.px = 0; this.py = this.r; this.vx = o.vx || 0; this.vy = o.vy || 0; if (o.pos) { [this.px, this.py, this.vx, this.vy] = o.pos; }
    this.t = 0; this.giro = 0; this.w = 0; this.mando = 0; this.gases = 0; this.empuje = 0; this.temp = 290; this.integridad = 1; this.apoyado = o.apoyado ?? true; this.roto = null; this.qMax = 0; this.gMax = 0; this.paracaidas = 0; this.patas = 0; this.aletas = 0; this.sueltas = []; this.eventos = []; this.piel = 290; this.escudo = o.escudo || 0; this.g = 1; this.inclina = o.inclina ?? 0; this.giro = this.inclina; this.fuego = false; this.altMax = 0; this.derivar();
  }
  // Actitud: ángulo desde la vertical del lugar. 0 apunta arriba, positivo se acuesta hacia adelante (este)
  get etapa() { return this.etapas[0]; }
  get masa() { let m = this.carga; for (const e of this.etapas) m += e.seco + e.quedan; return m; }
  get largo() { let l = this.op.punta || 0; for (const e of this.etapas) l += e.l; return l; }
  get diametro() { return Math.max(this.dCarga, ...this.etapas.map((e) => e.d)); }
  get dv() { // velocidad que queda por dar, sumando etapas (Tsiolkovski)
    let s = 0, m = this.carga; for (const e of [...this.etapas].reverse()) { const f = m + e.seco + e.quedan; s += (e.m ? e.m.Iv : e.solido ? e.solido.I : 0) * G0 * Math.log(f / (m + e.seco)); m = f; } return s; }
  derivar() {
    const r = this.r = Math.hypot(this.px, this.py); this.ang = Math.atan2(this.px, this.py); this.h = r - RT; const ux = this.px / r, uy = this.py / r; this.vv = this.vx * ux + this.vy * uy; this.vh = this.vx * uy - this.vy * ux; this.v = Math.hypot(this.vx, this.vy); this.x = this.X + this.ang * RT;
    const E = this.v * this.v / 2 - MU / r, L = r * this.vh, a = -MU / (2 * E), e = Math.sqrt(Math.max(0, 1 + 2 * E * L * L / (MU * MU))); this.orb = { a, e, ap: E < 0 ? a * (1 + e) - RT : Infinity, pe: L * L / MU / (1 + e) - RT, T: E < 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / MU) : Infinity };
    atmosfera(Math.min(86000, this.h), at); const k = this.h > 86000 ? Math.exp(-(this.h - 86000) / 6500) : 1; this.rho = at.rho * k; this.p = at.p * k; this.son = at.a; const va = Math.hypot(this.vh - (this.viento || 0) * Math.exp(-this.h / 20000), this.vv); this.va = va; this.mach = va / this.son; this.q = 0.5 * this.rho * va * va; this.incl = Math.atan2(this.vh - (this.viento || 0) * Math.exp(-this.h / 20000), this.vv); }
  encender() { const e = this.etapa; if (!e || this.fuego || e.quedan <= 0) return false; if (e.m && e.encendidos >= (e.enciende ?? e.m.enciende)) return false; e.encendidos++; this.fuego = true; this.tf = 0; this.eventos.push('enciende'); return true; }
  apagar() { if (this.fuego && !this.etapa?.solido) { this.fuego = false; this.eventos.push('apaga'); } }
  soltar() { if (this.etapas.length < 2) return null; const e = this.etapas.shift(); this.fuego = false; const s = { e, h: this.h, x: this.x, vh: this.vh, vv: this.vv - 2, giro: this.giro, w: (Math.random() - 0.5) * 0.3, t: 0 }; const u = 1.4; this.empujar(Math.sin(this.giro) * u, Math.cos(this.giro) * u); this.sueltas.push(s); this.eventos.push('separa'); return s; }
  empujar(dh, dv) { const ux = this.px / this.r, uy = this.py / this.r; this.vx += dv * ux + dh * uy; this.vy += dv * uy - dh * ux; }
  // consumo por segundo del conjunto a pleno
  gasto(e = this.etapa) { return e.solido ? e.comb / e.solido.T : (e.n || 1) * e.m.Fv / (e.m.Iv * G0); }
  paso(dt) {
    if (this.roto) return; this.t += dt; const e = this.etapa, h0 = this.h; let F = 0, md = 0; const pr = Math.min(1, this.p / 101325);
    if (this.fuego && e) {
      this.tf += dt; const sube = Math.min(1, this.tf / 0.6), n = e.n || 1;
      if (e.solido) { F = e.solido.F * sube; md = this.gasto(e); } else { const k = this.gases < 0.02 ? 0 : lim(this.gases, e.minimo ?? e.m.minimo, 1), u = this.unos && n > 1 ? this.unos / n : 1; F = n * (e.m.Fv - (e.m.Fv - e.m.Fm) * pr) * k * u * sube; md = this.gasto(e) * k * u; if (k === 0) { this.fuego = false; this.eventos.push('apaga'); } }
      if (e.quedan <= 0) { F = 0; md = 0; this.fuego = false; this.eventos.push('vacia'); } e.quedan = Math.max(0, e.quedan - md * dt);
    }
    this.empuje = F; const m = this.masa, d = this.diametro, S = Math.PI * d * d / 4; const g = MU / (this.r * this.r);
    // El aire: a lo largo del cuerpo y de costado
    const st = Math.sin(this.giro), ct = Math.cos(this.giro), wh = this.vh - (this.viento || 0) * Math.exp(-this.h / 20000), wv = this.vv; const lo = wh * st + wv * ct, la = wh * ct - wv * st, q = this.q; let fl = 0, fs = 0;
    if (q > 0.01) { const base = lo < 0 ? this.op.cdBase || 0.9 : cdMach(this.mach) * (this.op.cd || 1); fl = -0.5 * this.rho * Math.abs(lo) * lo * S * (base + this.aletas * 0.5); fs = -0.5 * this.rho * Math.abs(la) * la * d * this.largo * (this.op.cdLado ?? 0.75) - 0.5 * this.rho * Math.abs(lo) * la * S * (this.op.capsula ? 0.3 : 2.4); if (this.paracaidas > 0) { const k = -0.5 * this.rho * this.va * this.op.sPara * this.paracaidas; this.fpx = k * wh; this.fpv = k * wv; } else this.fpx = this.fpv = 0; } else this.fpx = this.fpv = 0;
    this.alfa = Math.atan2(Math.abs(la), lo);
    let ah = ((F + fl) * st + fs * ct + this.fpx) / m, av = ((F + fl) * ct - fs * st + this.fpv) / m; this.g = Math.hypot(ah, av) / G0;
    if (this.apoyado) { const riel = this.op.riel || 0; if (av > g || (riel && F / m > g * ct)) { this.apoyado = false; this.eventos.push('despega'); } else { this.vx = this.vy = 0; this.g = 1; this.derivar(); return; } }
    // Rumbo de la nave: el control empuja hacia donde pide el mando; el aire la endereza o la tumba
    const guiado = !this.op.sinGuia; if (guiado) { const fuerza = (this.fuego && !e.solido ? 1.1 : 0) + (this.op.rcs ? 0.28 : 0.10) + Math.min(1.2, this.aletas * q / 9000); const quiere = lim(this.mando, -1, 1) * (this.op.giroMax || 0.24); this.w += lim(quiere - this.w, -fuerza * dt, fuerza * dt); }
    const est = this.op.capsula ? 0.0009 : this.op.sinGuia ? 0.02 : -0.000004, ad = lo < 0 && !this.op.capsula ? 0 : la; if (q > 1) { const den = 0.5 * this.rho * this.va; if (this.op.capsula) { const er = Math.atan2(la, -lo); this.w += (lim(-er * q * est, -3, 3) - this.w * lim(den * 0.02, 0.2, 3)) * dt; } else if (this.op.sinGuia) { this.w += (lim(this.va > 6 ? Math.atan2(la, Math.max(1, lo)) : 0, -1, 1) * Math.min(60, den * 0.8) - this.w * Math.min(12, den * 0.35)) * dt; } else if (Math.abs(ad) > 1) this.w += lim(-ad * den * est * 5, -0.12, 0.12) * dt; }
    this.giro += this.w * dt - this.vh / this.r * dt; while (this.giro > Math.PI) this.giro -= 2 * Math.PI; while (this.giro < -Math.PI) this.giro += 2 * Math.PI;
    const ux = this.px / this.r, uy = this.py / this.r, gx = -g * ux + av * ux + ah * uy, gy = -g * uy + av * uy - ah * ux; this.vx += gx * dt; this.vy += gy * dt; this.px += this.vx * dt; this.py += this.vy * dt; this.derivar();
    // Calor: Sutton y Graves, contra lo que la piel irradia
    const Rn = this.op.capsula ? d * 1.2 : 0.35, flujo = 1.74e-4 * Math.sqrt(this.rho / Rn) * this.va ** 3, base = this.va > 900 ? flujo : 0; const cp = this.op.capsula ? 26000 : 14000; this.piel += (base - 0.85 * 5.67e-8 * (this.piel ** 4 - 250 ** 4)) / cp * dt; this.piel = lim(this.piel, 200, 4000); this.flujo = base;
    const deFrente = this.op.capsula ? Math.cos(this.giro - this.incl) < -0.55 : lo < 0; const aguanta = this.op.capsula ? (deFrente ? 3300 : 1250) : this.op.vuelve ? 1650 : 1350; this.limite = aguanta; if (this.piel > aguanta) this.integridad -= dt * (this.piel - aguanta) / 700; if (this.integridad <= 0) this.rompe('calor');
    if (this.q > this.qMax) this.qMax = this.q; if (this.g > this.gMax) this.gMax = this.g; this.altMax = Math.max(this.altMax, this.h); if (!this.op.capsula && !this.op.sinGuia && this.q * Math.sin(Math.min(this.alfa, Math.PI / 2)) > (this.op.aguanta || 9500) && lo > 0) { this.fatiga = (this.fatiga || 0) + dt; if (this.fatiga > 0.7) this.rompe('aire'); } else this.fatiga = Math.max(0, (this.fatiga || 0) - dt);
    if (this.op.gRompe && this.g > this.op.gRompe) this.rompe('peso'); if (this.paracaidas > 0 && this.paracaidas < 1) this.paracaidas = Math.min(1, this.paracaidas + dt * 0.4); if (this.patasPide) this.patas = Math.min(1, this.patas + dt * 0.45);
    for (const s of this.sueltas) { s.t += dt; s.vv -= g * dt; const r = Math.min(3, 0.5 * 1.225 * Math.exp(-s.h / 8000) * Math.hypot(s.vh, s.vv) * 0.02); s.vh -= s.vh * r * dt * 0.1; s.vv -= s.vv * r * dt * 0.1; s.h += s.vv * dt; s.x += s.vh * dt * RT / this.r; s.giro += s.w * dt; }
    if (this.h - (this.piso || 0) <= this.apoyo && this.vv <= 0 && h0 >= -50) this.toca();
  }
  get apoyo() { return this.baseA; }
  get baseA() { return this.op.centro ?? 0; }
  toca() { const v = -this.vv, l = Math.abs(this.vh), inc = Math.abs(this.giro); this.llego = { v, l, inc: inc * 57.3, x: this.x }; const ok = this.paracaidas > 0 ? v < 11 : this.op.vuelve ? v < 6 && l < 3 && inc < 0.16 && (this.op.agarra ? Math.abs(this.x - this.X) < 7 : this.patas > 0.9) : false; this.apoyado = true; this.vx = this.vy = 0; this.fuego = false; this.empuje = 0; if (ok) this.eventos.push('posado'); else if (this.op.sinGuia && this.paracaidas > 0) this.eventos.push('posado'); else this.rompe('piso'); }
  rompe(por) { if (this.roto) return; this.roto = por; this.fuego = false; this.empuje = 0; this.eventos.push('rompe'); }
}
// Hacia dónde va sin tocar nada: puntos [x, h] de la caída, hasta el piso o media vuelta
export function camino(c, n = 160, pasoT = 8) { const L = []; let { px, py, vx, vy } = c; for (let i = 0; i < n; i++) { const dt = pasoT; for (let k = 0; k < 4; k++) { const r = Math.hypot(px, py), g = MU / (r * r * r); vx -= px * g * dt / 4; vy -= py * g * dt / 4; px += vx * dt / 4; py += vy * dt / 4; } const r = Math.hypot(px, py); L.push([px, py]); if (r < RT) break; } return L; }
