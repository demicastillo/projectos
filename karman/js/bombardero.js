// Bombardero: un país que no existe y un polígono de pruebas. Cargar, llegar, calcular la caída, soltar y escapar de la onda.
import { suelo, AGUA } from './mundo/relieve.js';
import { Hongo, presion, frente } from './mundo/hongo.js';
import { Combate } from './combate.js';
import { h, boton, tabla } from './hoja.js';
import { aterrizar } from './misiones.js';
const G = 9.80665, lim = (v, a, b) => Math.min(b, Math.max(a, v)), piso = (x) => Math.max(suelo(x), AGUA), KM = (v) => Math.round(v * 3.6), R = Math.random, miles = (v) => Math.round(v).toLocaleString('es-AR');
// Una bomba en el aire: peso, superficie de freno y viento que cambia con la altura
const BOMBAS = { yeso: { kg: 110, cda: 0.035 }, grande: { kg: 4400, cda: 0.42 } }, PARACAIDAS = 42;
const vientoA = (J, x, y) => { const s = [0, 0], v = J.viento, g = v.golpe; v.golpe = null; const t = v.clima.turbulencia; v.clima = { ...v.clima, turbulencia: 0 }; v.en(x, y - piso(x), s); v.clima.turbulencia = t; v.golpe = g; return s[0]; };
function volarBomba(J, b, dt) { const B = b.B, cda = B.cda + (b.para && b.t > 1.5 ? PARACAIDAS * Math.min(1, (b.t - 1.5) / 1.5) : 0), rho = 1.225 * Math.exp(-b.y / 9000), ax = b.vx - vientoA(J, b.x, b.y), v = Math.hypot(ax, b.vy), k = Math.min(0.8 / dt, 0.5 * rho * cda * v / B.kg); b.vx -= ax * k * dt; b.vy -= (G + b.vy * k) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; }
// Dónde caería soltándola ahora
export function caeria(J, B, para, alto = 0) { const a = J.a, b = { B, para, x: a.x, y: a.y - 2, vx: a.vx, vy: a.vy, t: 0 }; let n = 0; while (b.y > piso(b.x) + alto && n++ < 900) volarBomba(J, b, b.t < 4 ? 0.1 : 0.25); return b; }

// La cuenta, en la planilla de la rodilla: cuánto antes hay que soltar
function planilla(J, X, B, para, alto) {
  const a = J.a, b = caeria(J, B, para, alto), s = Math.sign(a.vx) || 1, V = Math.abs(a.vx), H = a.y - piso(X) - alto, w = -vientoA(J, X, H * 0.6) * s, bruto = V * b.t, real = Math.abs(b.x - a.x); let v = Math.round(bruto * 0.7 / 100) * 100; const as = a.asistido;
  const num = h('b', {}, ''), der = h('p', { class: 'nota' }, ''), pinta = () => { num.textContent = `${miles(v)} m antes`; const e = v - real; der.textContent = !as ? '' : Math.abs(e) < 60 ? 'Cierra' : e > 0 ? 'Muy temprano: se queda corta' : 'Muy tarde: pasa de largo'; };
  const reg = h('input', { type: 'range', min: 0, max: Math.ceil(bruto * 1.25 / 100) * 100, step: 50, 'aria-label': 'Distancia para soltar' }); reg.value = v; reg.oninput = () => { v = +reg.value; pinta(); }; pinta();
  J.papel({ titulo: 'La cuenta', sub: 'Cuántos metros antes hay que soltar', cerrable: false, cuerpo: [tabla([[`Desde ${miles(H)} m tarda`, `${b.t.toFixed(0)} s`], ['Sobre el suelo vas a', `${Math.round(V)} m por segundo`], ['Viento', w > 1 ? `${KM(w)} km/h de frente: la frena` : w < -1 ? `${KM(-w)} km/h de cola: la empuja` : 'calmo'], ['Sin aire caería a', `${miles(bruto)} m`], ['El aire le quita', as ? `${miles(bruto - real)} m` : para ? 'más de la mitad' : B.kg > 1000 ? 'poco, es pesada' : 'algo']]), h('div', { class: 'regla' }, num, reg), der], pie: [boton('Marcar ahí', () => { J.e.antes = v; J.hoja.cerrar(); }, true)] });
}

// Todo lo que pasa después del destello
export class Estallido {
  constructor(J, x, y, kt) {
    this.J = J; this.x = x; this.y = y; this.kt = kt; this.t = 0; this.paso_ = 0; const a = J.a; this.h = new Hongo(J.esc.s, J.esc.tex.humo); { const dx = x - a.x, d = Math.max(3500, Math.hypot(dx, y - a.y)); this.h.poner(a.x + dx * 0.5, y, -Math.sqrt(Math.max(9e6, d * d - dx * dx * 0.25)), kt); }; J.esc.extra.add(this.h); this.luz = document.querySelector('#destello'); this.luz.hidden = false; this.d0 = Math.hypot(a.x - x, a.y - y); this.mira = 1;
    J.son.golpe?.(0.05, 30, 0); J.cosas.L.filter((c) => c.casa).forEach((c) => { c.d = Math.abs(c.x - x); });
  }
  camara(dt) {
    const J = this.J, a = J.a, c = J.camara; if (this.t < 0.3 || this.suelta) return; const k = lim((this.t - 0.3) / 1.6, 0, 1), q = 3 * k * k - 2 * k * k * k, dx = this.h.x - a.x, dz = this.h.z, m = Math.hypot(dx, dz), ux = dx / m, uz = dz / m, top = Math.max(this.h.alto, this.y + 900), s = Math.sign(dx) || 1;
    c.fijo = { rel: [-ux * 58 * q + uz * 15 * s * q, 2 + 7 * q, 30 * (1 - q) - uz * 58 * q - ux * 15 * s * q], fov: 34 + 10 * q, mira: [a.x + ux * m * q, a.y + (top * 0.45 - a.y) * q * 0.92, (a.z || 0) + uz * m * q] };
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
    modo: 'bombardero', avion: 'lincoln', hora: o.hora || 'manana', tiempo: 'despejado', clima: o.clima || { nombre: 'Polígono', viento: o.viento ?? -6, turbulencia: 0.4 }, nafta: o.nafta ?? 0.35, carga: B.kg, cargaX: 0.3, sinBotones: ['tonel'], rasante: true, sinConsejo: true, salida: { x: X - (o.cerca ? 9400 : 13500), y: alto - 150, v: 104, motor: 0.8 }, menor: true, escribe: (v) => `${v} m`,
    inicio: (J) => { pueblo(J, X); J.r.hay = 1; J.mira = () => { if (J.e.p !== 1 || J.r.b || !J.a.asistido || J.a.giro) return null; const b = caeria(J, B, para, 0); return { x: b.x, y: piso(b.x) + 1 }; }; o.empezar?.(J); }, sinc: (J) => { J.viento.golpe = null; if (J.r.b) { J.cosas.sacar(J.r.b.c); J.r.b = null; } J.a.carga = J.e.solto ? 0 : B.kg; },
    fisica: (J, p) => { J.r.C?.fisica(p); }, alSalirDe: (J) => { J.viento.golpe = null; },
    paso: (J, dt) => {
      const a = J.a; J.r.C?.paso(dt); const b = J.r.b; if (b) { b.ac = (b.ac || 0) + dt; while (b.ac >= 0.05) { b.ac -= 0.05; volarBomba(J, b, 0.05); } b.c.x = b.x; b.c.y = b.y; b.c.giro = Math.atan2(b.vy, b.vx); if (b.par) { b.par.x = b.x; b.par.y = b.y + 5; } const s = Math.sign(a.vx); J.r.te = Math.max(0, b.tf - b.t); if (b.y <= piso(b.x) + J.e.alt) { J.cosas.sacar(b.c); if (b.par) J.cosas.sacar(b.par); J.e.error = Math.round(Math.abs(b.x - X)); J.r.b = null; J.r.E = new Estallido(J, b.x, b.y, kt); J.r.ok = 1; J.acciones([{ id: 'mirar', n: 'Mirar', f: (q) => { if (q) { if (J.r.E.suelta) J.r.E.suelta = false; else J.r.E.soltarCamara(); } } }]); } }
      if (J.r.E) { J.r.E.paso(dt); if (J.r.E.t > 26 && !J.r.vio) { J.r.vio = 1; J.r.E.soltarCamara(); } }
    },
    pasos: [
      { meta: { x: X, n: 'Blanco' }, texto: (J) => (Math.abs(J.a.y - piso(X) - alto) > 250 ? `Nivelá a ${miles(alto)} metros` : 'Nivelado y parejo hasta la cuenta'), listo: (J) => X - J.a.x < (o.cerca ? 8300 : 9800), salir: (J) => { J.r.cuenta = 1; } },
      { entrar: (J) => { J.e.alt = 480; J.e.solto = false; if (J.e.antes === undefined) planilla(J, X, B, para, J.e.alt); J.acciones([{ id: 'suelta', n: 'Soltar', f: (s) => { if (!s || J.e.solto || J.r.b) return; const f = caeria(J, B, para, J.e.alt); J.e.solto = true; J.a.carga = 0; const a = J.a, c = J.cosas.poner('bomba', a.x, a.y - 2.4, 0, { vuela: true, escala: 1.5, giro: a.theta }); J.r.b = { B, para, c, x: a.x, y: a.y - 2.4, vx: a.vx, vy: a.vy, t: 0, tf: f.t, par: para ? J.cosas.poner('paracaidas', a.x, a.y, 0, { vuela: true, escala: 2.2 }) : null }; J.son.golpe(0.4, 70, 0); J.camara.sacudon += 1.5; } }]); }, cada: (J) => { J.meta = J.e.solto ? { x: J.a.x + 9000 * (X > J.a.x ? -1 : 1), n: 'Escapá' } : { x: X - (J.e.antes || 0), n: 'Soltar' }; if (!J.e.solto && J.a.x > X + 1500) J.perder('Te pasaste. Soltá cuando la marca toque el blanco'); }, texto: (J) => (J.e.solto ? '' : `${miles(Math.max(0, X - (J.e.antes || 0) - J.a.x))} m para soltar`), listo: (J) => J.e.solto },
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
      inicio: (J) => { L.forEach((x) => J.cosas.poner('blanco', x, null, 0)); J.e.err = []; J.e.n = 6; J.r.v = []; J.mira = () => { if (J.a.giro) return null; const b = caeria(J, B, 0); return J.a.asistido ? { x: b.x, y: piso(b.x) + 1 } : null; }; J.acciones([{ id: 'suelta', n: 'Soltar', sub: () => `quedan ${J.e.n}`, f: (s) => { if (!s || J.e.n <= 0) return; J.e.n--; const a = J.a; J.r.v.push({ B, x: a.x, y: a.y - 2, vx: a.vx, vy: a.vy, t: 0, c: J.cosas.poner('bomba', a.x, a.y - 2, 0, { vuela: true, escala: 0.5, giro: a.theta }) }); J.son.golpe(0.2, 110, 0); } }]); },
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
