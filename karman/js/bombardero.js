// Bombardero: un país que no existe y un polígono de pruebas. Cargar, llegar, calcular la caída, soltar y escapar de la onda.
import { suelo, AGUA } from './mundo/relieve.js';
import { Hongo, presion, frente } from './mundo/hongo.js';
import { Combate } from './combate.js';
import { aterrizar } from './misiones.js';
const G = 9.80665, lim = (v, a, b) => Math.min(b, Math.max(a, v)), piso = (x) => Math.max(suelo(x), AGUA), R = Math.random, miles = (v) => Math.round(v).toLocaleString('es-AR');
// Una bomba en el aire: peso, superficie de freno y viento que cambia con la altura
const BOMBAS = { yeso: { kg: 110, cda: 0.035 }, grande: { kg: 4400, cda: 0.42 } }, PARACAIDAS = 42;
const vientoA = (J, x, y) => { const s = [0, 0], v = J.viento, g = v.golpe; v.golpe = null; const t = v.clima.turbulencia; v.clima = { ...v.clima, turbulencia: 0 }; v.en(x, y - piso(x), s); v.clima.turbulencia = t; v.golpe = g; return s[0]; };
function volarBomba(J, b, dt) { const B = b.B, cda = B.cda + (b.para && b.t > 1.5 ? PARACAIDAS * Math.min(1, (b.t - 1.5) / 1.5) : 0), rho = 1.225 * Math.exp(-b.y / 9000), ax = b.vx - vientoA(J, b.x, b.y), v = Math.hypot(ax, b.vy), k = Math.min(0.8 / dt, 0.5 * rho * cda * v / B.kg); b.vx -= ax * k * dt; b.vy -= (G + b.vy * k) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; }
// Dónde caería soltándola ahora
export function caeria(J, B, para, alto = 0) { const a = J.a, b = { B, para, x: a.x, y: a.y - 2, vx: a.vx, vy: a.vy, t: 0 }; let n = 0; while (b.y > piso(b.x) + alto && n++ < 900) volarBomba(J, b, b.t < 4 ? 0.1 : 0.25); return b; }

// Lo que cuelga de la panza en cualquier vuelo: de yeso, comunes o la grande
export const CARGAS = {
  yeso: { n: 'Yeso', B: { kg: 110, cda: 0.035 }, escala: 0.5 }, comun: { n: 'Bomba', B: { kg: 250, cda: 0.06 }, escala: 0.6, fuerza: 1 }, gorda: { n: 'Bomba', B: { kg: 500, cda: 0.085 }, escala: 0.8, fuerza: 1.7 }, atomica: { n: 'Soltar', B: BOMBAS.grande, escala: 1.5, alto: 480 },
};
export class Panza {
  constructor(J, { tipo, n, kt = 20 }) { this.J = J; this.c = CARGAS[tipo]; this.tipo = tipo; this.n = n; this.n0 = n; this.kt = kt; this.v = []; this.E = null; J.a.carga = n * this.c.B.kg; }
  boton() { return { id: 'bomba', n: this.c.n, sub: () => (this.tipo === 'atomica' ? `${this.kt} kt` : `quedan ${this.n}`), f: (s) => { this.apreta = s && this.n0 > 5 ? 0.4 : 0; if (s) this.soltar(); } }; }
  soltar() {
    const J = this.J, a = J.a, C = this.c; if (this.n <= 0 || a.estrellado || a.giro) return; if (a.enSuelo) return J.decir('En tierra no', 1.6); this.n--; a.carga = this.n * C.B.kg; const c = J.cosas.poner('bomba', a.x, a.y - 1.8, 0, { vuela: true, escala: C.escala, giro: a.theta, sombra: true }); this.v.push({ B: C.B, c, x: a.x, y: a.y - 1.8, vx: a.vx, vy: a.vy, t: 0, de: a.alturaRuedas }); J.son.golpe(this.tipo === 'atomica' ? 0.4 : 0.22, 90, 0); if (this.tipo === 'atomica') J.decir('Cayendo. Date vuelta y alejate a fondo', 4);
  }
  mira() { const J = this.J, a = J.a; if (this.n <= 0 || a.enSuelo || a.giro || !a.asistido) return null; const b = caeria(J, this.c.B, 0); return { x: b.x, y: piso(b.x) + 1, bomba: true }; }
  paso(dt) {
    const J = this.J, C = this.c; if (this.apreta && !J.a.estrellado) { this.apreta -= dt; if (this.apreta <= 0) { this.apreta = 0.4; if (this.n > 0) this.soltar(); } } this.E?.paso(dt); if (this.E && this.E.t > 26 && !this.E.suelta) this.E.soltarCamara();
    this.v = this.v.filter((b) => {
      b.ac = (b.ac || 0) + dt; while (b.ac >= 0.02) { b.ac -= 0.02; volarBomba(J, b, 0.02); const agua = piso(b.x) <= AGUA + 0.1; if (b.y <= piso(b.x) + (C.alto || 0.4)) { if (agua && this.rebota?.(b)) continue; b.fin = 1; break; } if (this.toca?.(b)) { b.fin = 2; break; } }
      b.c.x = b.x; b.c.y = b.y; if (!b.gira) b.c.giro = Math.atan2(b.vy, b.vx); else b.c.giro -= dt * b.gira; if (!b.fin) return true; J.cosas.sacar(b.c);
      if (this.tipo === 'atomica') { this.E?.soltarCamara(); this.E = new Estallido(J, b.x, b.y, this.kt); J.bit.x.hechos.atomica = (J.bit.x.hechos.atomica || 0) + 1; } else if (C.fuerza) explotar(J, b.x, b.y, C.fuerza); else { for (let i = 0; i < 14; i++) J.esc.part.echar('vapor', b.x, piso(b.x) + 1, 0, R() * 16 - 8, 4 + R() * 12, R() * 8 - 4, 3); J.son.golpe(0.5, 60, Math.min(4, Math.abs(J.a.y - b.y) / 340)); }
      this.alCaer?.(b); return false;
    });
  }
  limpiar() { const J = this.J; this.apreta = 0; this.v.forEach((b) => J.cosas.sacar(b.c)); this.v = []; J.a.carga = this.n * this.c.B.kg; J.viento.golpe = null; }
}
// Una bomba común: tierra o agua para arriba, esquirlas alrededor, y golpea también al que la tiró si pasa muy bajo
export function explotar(J, x, y, k = 1) {
  const P = J.esc.part, agua = piso(x) <= AGUA + 0.1, d = Math.hypot(x - J.a.x, y - J.a.y); for (let i = 0; i < 26 * k; i++) { const u = R() * 26 - 13; if (agua) P.echar('agua', x + u * 0.3, AGUA + 0.5, R() * 6 - 3, u, 14 + R() * 30, R() * 10 - 5, 2 + R() * 3 * k); else { P.echar(i % 3 ? 'fuego' : 'negro', x + u * 0.3, y + R() * 3, R() * 6 - 3, u, 4 + R() * 17, R() * 12 - 6, 2 + R() * 3 * k); P.echar(i % 2 ? 'tierra' : 'negro', x + u * 0.2, y + 1, R() * 4 - 2, u * 1.4, 8 + R() * 22, R() * 14 - 7, 1.4 + R() * 2.4 * k); } }
  if (d < 9000) J.son.explosion(d + 30); if (d < 500) J.camara.sacudon += 4 * k * (1 - d / 500); for (const c of J.cosas.L.filter((q) => q.vida > 0)) { const e = Math.max(0, Math.abs(c.x - x) - (c.ancho || 5)); if (e < 24 * k) { c.vida -= 3.4 * k * (1 - e / (26 * k)); if (c.vida <= 0) (J.r.C ? J.r.C.destruir(c) : J.cosas.sacar(c)); } }
  if (d < 38 * k && !J.a.estrellado) { const g = 0.9 * (1 - d / (40 * k)); J.a.dano.ala = Math.min(0.95, J.a.dano.ala + g * 0.6); J.a.dano.motor = Math.min(0.95, J.a.dano.motor + g * 0.5); J.decir('Muy bajo: te alcanzaron tus esquirlas', 3); }
}

// Todo lo que pasa después del destello
export class Estallido {
  constructor(J, x, y, kt) {
    this.J = J; this.x = x; this.y = y; this.kt = kt; this.t = 0; this.paso_ = 0; const a = J.a; this.h = new Hongo(J.esc.s, J.esc.tex.humo); { const dx = x - a.x, d = Math.max(4900, Math.hypot(dx, y - a.y)); this.h.poner(a.x + dx * 0.5, y, -Math.sqrt(Math.max(9e6, d * d - dx * dx * 0.25)), kt); }; J.esc.extra.add(this.h); this.luz = document.querySelector('#destello'); this.luz.hidden = false; this.d0 = Math.hypot(a.x - x, a.y - y); this.mira = 1;
    J.son.golpe?.(0.05, 30, 0); J.cosas.L.filter((c) => c.casa).forEach((c) => { c.d = Math.abs(c.x - x); });
  }
  camara(dt) {
    const J = this.J, a = J.a, c = J.camara; if (this.t < 0.3 || this.suelta) return; const k = lim((this.t - 0.3) / 1.6, 0, 1), q = 3 * k * k - 2 * k * k * k, dx = this.h.x - a.x, dz = this.h.z, m = Math.hypot(dx, dz), ux = dx / m, uz = dz / m, s = Math.sign(dx) || 1, by = a.y - Math.tan(0.27 - Math.min(0.1, Math.max(0, this.h.alto - a.y) / 20000)) * m;
    c.fijo = { rel: [-ux * 64 * q + uz * 19 * s * q, 2 + 12 * q, 30 * (1 - q) - uz * 64 * q - ux * 19 * s * q], fov: 34 + 13 * q, mira: [a.x + ux * m * q, a.y + (by - a.y) * q, (a.z || 0) + uz * m * q] };
  }
  soltarCamara() { if (this.suelta) return; this.suelta = true; this.J.camara.fijo = null; }
  paso(dt) {
    const J = this.J, a = J.a, kt = this.kt; this.t += dt; this.h.ta = this.t; const t = this.t, d = Math.hypot(a.x - this.x, a.y - this.y), F = frente(t, kt); this.luz.style.opacity = t < 0.12 ? 1 : (Math.exp(-(t - 0.12) * 1.5)).toFixed(3); if (t > 5 && !this.luz.hidden) this.luz.hidden = true;
    if (!J.med?.manual) this.camara(dt); for (const c of J.cosas.L) if (c.casa && !c.volo && F > c.d) { c.volo = true; const p = presion(Math.hypot(c.d, this.y - c.y), kt); if (p > 20) { for (let i = 0; i < 8; i++) J.esc.part.echar(i % 3 ? 'polvo' : 'tierra', c.x + R() * 6, c.y + R() * 4, c.z, Math.sign(c.x - this.x) * (20 + R() * 60), 4 + R() * 16, R() * 8, 3); J.cosas.sacar(c); } else c.giro = 0.05; }
    if (!this.paso_ && F >= d) { this.paso_ = 1; this.pega(d); } if (this.paso_ === 1) { this.tg += dt; const k = Math.exp(-this.tg / (0.5 + kt / 60)) - 0.28 * Math.exp(-(((this.tg - 2) / 0.8) ** 2)); J.viento.golpe = [this.ux * k, this.uy * k]; if (this.tg > 4) { this.paso_ = 2; J.viento.golpe = null; } }
  }
  pega(d) {
    const J = this.J, a = J.a, p = this.kpa = presion(d, this.kt), cola = Math.sign(a.vx) === Math.sign(a.x - this.x) && !a.giro, u = p * 1000 / (1.1 * 330); this.dist = d; this.tg = 0; const nx = (a.x - this.x) / d, ny = (a.y - this.y) / d; this.ux = u * nx; this.uy = u * ny * 0.6; J.son.explosion(0); J.son.rafaga(9, 'lowpass', 260, 40, 1.1, 0.2, 0.6); J.camara.sacudon += lim(p * 2.2, 2, 16); navigator.vibrate?.([200, 60, 300]);
    const dano = lim((p * (cola ? 0.7 : 1.15) - 3.2) / 6, 0, 2); a.omega += (R() < 0.5 ? -1 : 1) * lim(p * 0.03, 0, 0.35); if (dano > 0.05) { a.dano.mandos = Math.min(0.85, a.dano.mandos + dano * 0.4); a.dano.motor = Math.min(0.95, a.dano.motor + dano * 0.5); } this.dano = dano; if (dano >= 1) { a.asistido = false; a.romperAla('onda'); J.decir('La onda te alcanzó de lleno', 4); } else J.decir(dano > 0.3 ? 'Se soltaron remaches. Todavía vuela' : p > 1.5 ? 'Ahí pasó la onda' : 'Apenas un golpe', 3);
  }
}

const CERCA = { n: 'Altura de la corrida', k: 'alto', ops: [[3200, '3.200 m'], [4800, '4.800 m'], [6200, '6.200 m']], nota: 'Más alto te da tiempo de escapar y es más difícil acertar' };
const YAPA = { n: 'Potencia', k: 'kt', ops: [[12, '12 kilotones'], [20, '20 kilotones'], [60, '60 kilotones']], nota: 'La onda de 60 alcanza al doble de distancia' };
const FRENO = { n: 'Caída', k: 'para', ops: [[0, 'Libre'], [1, 'Con paracaídas']], nota: 'Con paracaídas tarda mucho más, y el viento se la lleva' };
const pueblo = (J, X) => { for (let i = 0; i < 26; i++) { const x = X + (i - 13) * 95 + (i * 37 % 40), z = -30 - (i * 53 % 190); Object.assign(J.cosas.poner('silueta', x, null, z, { escala: 1.3 + (i % 3) * 0.35, rotY: (i % 5) * 0.12 }), { casa: true }); } J.r.bl = J.cosas.poner('blanco', X, null, -6, { escala: 2.4 }); };

export function grande(o) {
  const { X, kt, alto, para } = o; const B = BOMBAS.grande;
  return {
    modo: 'bombardero', avion: 'lincoln', hora: o.hora || 'manana', tiempo: 'despejado', clima: o.clima || { nombre: 'Polígono', viento: o.viento ?? -6, turbulencia: 0.4 }, nafta: o.nafta ?? 0.35, carga: B.kg, cargaX: 0.3, sinBotones: ['tonel'], rasante: true, sinConsejo: true, salida: { x: X - (o.cerca ? 7000 : 13500), y: alto - 150, v: 104, motor: 0.8 }, menor: true, escribe: (v) => `${v} m`,
    inicio: (J) => { pueblo(J, X); J.r.hay = 1; J.mira = () => { if (J.e.p !== 1 || J.r.b || !J.a.asistido || J.a.giro) return null; const b = caeria(J, B, para, 0); return { x: b.x, y: piso(b.x) + 1, bomba: true }; }; o.empezar?.(J); }, sinc: (J) => { J.viento.golpe = null; if (J.r.b) { J.cosas.sacar(J.r.b.c); J.r.b = null; } J.a.carga = J.e.solto ? 0 : B.kg; },
    fisica: (J, p) => { J.r.C?.fisica(p); }, alSalirDe: (J) => { J.viento.golpe = null; },
    paso: (J, dt) => {
      const a = J.a; J.r.C?.paso(dt); const b = J.r.b; if (b) { b.ac = (b.ac || 0) + dt; while (b.ac >= 0.05) { b.ac -= 0.05; volarBomba(J, b, 0.05); } b.c.x = b.x; b.c.y = b.y; b.c.giro = Math.atan2(b.vy, b.vx); if (b.par) { b.par.x = b.x; b.par.y = b.y + 5; } const s = Math.sign(a.vx); J.r.te = Math.max(0, b.tf - b.t); if (b.y <= piso(b.x) + J.e.alt) { J.cosas.sacar(b.c); if (b.par) J.cosas.sacar(b.par); J.e.error = Math.round(Math.abs(b.x - X)); J.r.b = null; J.r.E = new Estallido(J, b.x, b.y, kt); J.r.ok = 1; J.acciones([{ id: 'mirar', n: 'Mirar', sub: () => '', f: (q) => { if (q) { if (J.r.E.suelta) J.r.E.suelta = false; else J.r.E.soltarCamara(); } } }]); } }
      if (J.r.E) { J.r.E.paso(dt); if (J.r.E.t > 26 && !J.r.vio) { J.r.vio = 1; J.r.E.soltarCamara(); } }
    },
    pasos: [
      { meta: { x: X, n: 'Blanco' }, texto: (J) => (Math.abs(J.a.y - piso(X) - alto) > 250 ? `Nivelá a ${miles(alto)} metros` : 'Nivelado y parejo'), listo: (J) => X - J.a.x < (o.cerca ? 6200 : 9800) },
      { entrar: (J) => { J.e.alt = 480; J.e.solto = false; J.sale = () => { const b = caeria(J, B, para, J.e.alt); return Math.abs(b.x - J.a.x); }; J.acciones([{ id: 'suelta', n: 'Soltar', f: (s) => { if (!s || J.e.solto || J.r.b) return; const f = caeria(J, B, para, J.e.alt); J.e.solto = true; J.a.carga = 0; const a = J.a, c = J.cosas.poner('bomba', a.x, a.y - 2.4, 0, { vuela: true, escala: 1.5, giro: a.theta }); J.r.b = { B, para, c, x: a.x, y: a.y - 2.4, vx: a.vx, vy: a.vy, t: 0, tf: f.t, par: para ? J.cosas.poner('paracaidas', a.x, a.y, 0, { vuela: true, escala: 2.2 }) : null }; J.son.golpe(0.4, 70, 0); J.camara.sacudon += 1.5; } }]); }, cada: (J) => { J.meta = J.e.solto ? { x: J.a.x + 9000 * (X > J.a.x ? -1 : 1), n: 'Escapá' } : { x: X, n: 'Blanco' }; if (!J.e.solto && J.a.x > X + 1500) J.perder('Te pasaste. Soltá cuando la marca toque el blanco'); }, texto: (J) => (J.e.solto ? '' : (() => { const f = X - J.sale() - J.a.x; return f > 40 ? `Soltá en ${miles(f)} m` : f > -220 ? '¡Soltá!' : `Ya te pasaste ${miles(-f)} m`; })()), listo: (J) => J.e.solto },
      { entrar: (J) => { J.acciones([]); }, texto: (J) => (J.r.E ? '' : `Media vuelta y a fondo, en bajada suave. ${Math.ceil(J.r.te ?? 99)} s`), cada: (J) => { if (!J.r.E && !J.r.b && J.e.tp > 1) J.perder('Volvé a la corrida'); if (!J.r.E) J.meta = { x: J.a.x + 9000 * (J.a.x < X ? -1 : 1), n: 'Escapá' }; else J.meta = null; }, listo: (J) => J.r.E && J.r.E.paso_ >= 2 && J.r.E.t > 24 && !J.a.estrellado && !J.a.roto.ala },
      ...(o.vuelve ? [aterrizar('salar')] : []),
    ],
    fin: (J) => { const E = J.r.E, e = J.e.error; J.viento.golpe = null; return { titulo: o.cierre || 'Quedó en el horizonte', texto: e < 250 ? 'La marca estaba en el centro.' : e < 700 ? 'Cerca. Con esa potencia, alcanzó.' : 'Cayó lejos del blanco.', datos: [['Error', `${miles(e)} m`], ['Te alcanzó a', `${(E?.dist / 1000 || 0).toFixed(1).replace('.', ',')} km`], ['Empuje de la onda', `${(E?.kpa || 0).toFixed(1).replace('.', ',')} kPa`]], marca: e, pesos: Math.max(60, 320 - Math.round(e / 5)), ...(o.fin?.(J) || {}) }; },
  };
}
const M = (id, titulo, d, dec, armar) => ({ id: 'bom-' + id, titulo, d, avion: 'lincoln', dec, armar: (q) => ({ id: 'bom-' + id, titulo, avion: 'lincoln', ...armar(q) }) });
export const BOMBARDEOS = [
  M('yeso', 'Bombas de yeso', 'Tres blancos en el salar, sin apuro', [{ n: 'Altura', k: 'alto', ops: [[900, '900 m'], [1800, '1.800 m'], [3000, '3.000 m']], nota: 'Más alto, más caen con el viento' }, { n: 'Viento', k: 'v', ops: [[-4, 'Poco'], [-13, 'Mucho']] }], (q) => {
    const B = BOMBAS.yeso, L = [51000, 53400, 55600]; return { modo: 'bombardero', hora: 'manana', tiempo: 'despejado', clima: { nombre: 'Salar', viento: q.v, turbulencia: 0.6 }, nafta: 0.3, carga: 900, rasante: true, sinConsejo: true, sinBotones: ['tonel'], menor: true, salida: { x: 45500, y: q.alto, v: 92, motor: 0.65 },
      inicio: (J) => { L.forEach((x) => J.cosas.poner('blanco', x, null, 0)); J.e.err = []; J.e.n = 6; J.r.v = []; J.mira = () => { if (J.a.giro) return null; const b = caeria(J, B, 0); return J.a.asistido ? { x: b.x, y: piso(b.x) + 1, bomba: true } : null; }; J.acciones([{ id: 'suelta', n: 'Soltar', sub: () => `quedan ${J.e.n}`, f: (s) => { if (!s || J.e.n <= 0) return; J.e.n--; const a = J.a; J.r.v.push({ B, x: a.x, y: a.y - 2, vx: a.vx, vy: a.vy, t: 0, c: J.cosas.poner('bomba', a.x, a.y - 2, 0, { vuela: true, escala: 0.5, giro: a.theta }) }); J.son.golpe(0.2, 110, 0); } }]); },
      sinc: (J) => { J.r.v.forEach((b) => J.cosas.sacar(b.c)); J.r.v = []; },
      paso: (J, dt) => { J.r.v = J.r.v.filter((b) => { for (let i = 0; i < 3; i++) volarBomba(J, b, dt / 3); b.c.x = b.x; b.c.y = b.y; b.c.giro = Math.atan2(b.vy, b.vx); if (b.y > piso(b.x)) return true; J.cosas.sacar(b.c); for (let i = 0; i < 14; i++) J.esc.part.echar('vapor', b.x, piso(b.x) + 1, 0, R() * 16 - 8, 4 + R() * 12, R() * 8 - 4, 3); J.son.golpe(0.5, 60, Math.min(4, Math.abs(J.a.y - b.y) / 340)); let k = -1, m = 1e9; L.forEach((x, i) => { const e = Math.abs(x - b.x); if (e < m) { m = e; k = i; } }); if (m < 400) { J.e.err[k] = Math.min(J.e.err[k] ?? 1e9, Math.round(m)); J.decir(`A ${Math.round(m)} metros`, 2.5); } else J.decir('Muy lejos', 2); return false; }); if (J.e.n <= 0 && !J.r.v.length && L.some((_, i) => J.e.err[i] === undefined)) J.perder('Se acabaron. Una por blanco, y guardá las demás para corregir'); },
      pasos: [{ cada: (J) => { const i = L.findIndex((_, j) => J.e.err[j] === undefined); J.meta = i >= 0 ? { x: L[i], n: `Blanco ${i + 1}` } : null; if (J.a.y < q.alto * 0.75) J.perder(`No bajes de ${miles(q.alto)} metros: así no vale`); }, texto: 'Soltá con la marca sobre el círculo', listo: (J) => L.every((_, i) => J.e.err[i] !== undefined) }],
      fin: (J) => { const m = Math.round(J.e.err.reduce((s, v) => s + v, 0) / 3); return { titulo: m < 26 ? 'Las tres adentro' : 'Tres de yeso', datos: J.e.err.map((v, i) => [`Blanco ${i + 1}`, `${v} m`]), marca: m, pesos: Math.max(40, 220 - m) }; } };
  }),
  M('poligono', 'El polígono', 'Una sola, y hay que estar lejos', [YAPA, CERCA, FRENO], (q) => grande({ X: 58000, cerca: 1, ...q })),
  M('noche', 'Noche en el salar', 'De noche se ve la sombra del avión en las nubes', [YAPA, CERCA, FRENO], (q) => grande({ X: 58000, cerca: 1, ...q, hora: 'noche', viento: -11 })),
  M('varnia', 'La represa de Varnia', 'Un país que no existe. Sus cazas, sí', [YAPA, CERCA, { n: 'Escolta', k: 'esc', ops: [[1, 'Un caza'], [2, 'Dos cazas']], nota: 'El segundo se paga: 120 pesos menos' }], (q) => grande({ X: 58000, ...q, para: 0, hora: 'ocaso', viento: -7, cierre: 'Varnia quedó atrás',
    empezar: (J) => { const C = J.r.C = new Combate(J, {}); C.yo.vida = 1.6; const a = J.a; for (let i = 0; i < q.esc; i++) C.sumar('p51d', a.x - 200 - i * 160, a.y + 120 + i * 90, 130, 1, { bando: 0, piloto: 0.8, nombre: 'Escolta' }); C.sumar('bf109', a.x + 5200, a.y + 300, 130, -1, { piloto: 0.4 }); C.sumar('fw190', a.x + 9500, a.y + 500, 130, -1, { piloto: 0.5 }); }, fin: (J) => ({ pesos: Math.max(40, 420 - Math.round(J.e.error / 5) - (q.esc - 1) * 120) }) })),
];
