// La memoria del juego: opciones, vuelos anotados, sellos y el primer vuelo entero.
import { PISTAS, suelo } from './mundo/relieve.js';
const CLAVE = 'karman', PRIMERO = 'karman-primero', lim = (v, a, b) => Math.min(b, Math.max(a, v)), r1 = (v) => Math.round(v * 10) / 10;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const SELLOS = [
  { id: 'solo', t: 'Solo', p: 'Aterrizar en una pista' }, { id: 'pluma', t: 'Pluma', p: 'Que ni se sienta' }, { id: 'condor', t: 'El Cóndor', p: 'Bajar en El Cóndor' }, { id: 'agua', t: 'Mojado', p: 'Con lluvia o nieve' },
  { id: 'noche', t: 'De noche', p: 'Aterrizar de noche' }, { id: 'rulo', t: 'Rulo', p: 'Una vuelta entera' }, { id: 'setec', t: '700', p: '700 kilómetros por hora' }, { id: 'techo', t: '8.000', p: 'Subir a 8.000 metros' }, { id: 'planeo', t: 'Sin motor', p: 'Aterrizar sin motor' },
];
const PISTA = (x) => PISTAS.find((p) => x > p.x0 - 60 && x < p.x1 + 60), NOMBRE = (x) => { const p = PISTA(x); return p ? p.nombre : 'Campo'; };

export class Bitacora {
  constructor() { const m = leer(CLAVE) || {}; this.op = m.op || {}; if (!m.op) for (const k of ['manejo', 'palanca']) if (m[k]) this.op[k] = m[k]; this.mejor = m.mejor || 0; this.vuelos = Array.isArray(m.vuelos) ? m.vuelos : []; this.sellos = m.sellos || {}; this.n = m.n || this.vuelos.length; this.seg = m.seg || 0; this.lejos = m.lejos || null; this.notas = m.notas || []; this.v = null; }
  guardar() { const { op, mejor, sellos, n, seg, lejos, notas } = this; let vuelos = this.vuelos.slice(-40); while (!poner(CLAVE, { op, mejor, vuelos, sellos, n, seg, lejos, notas }) && vuelos.length > 4) vuelos = vuelos.slice(8); }
  get primero() { return leer(PRIMERO); }

  // ————— Un vuelo —————
  empezar(a, ctx) { this.v = { ctx, t: 0, sig: 0, m: [], x0: a.x, de: ctx.salida === 'aire' ? 'En el aire' : NOMBRE(a.x), alto: 0, veloz: 0, g: 1, gm: 1, calor: 0, peor: [], vuelta: 0, th: a.theta, atras: 0, dist: 0, x: a.x, nuevos: [], saltos: [] }; }
  paso(a, dt) {
    const v = this.v; if (!v || a.estrellado) return; v.t += dt; v.alto = Math.max(v.alto, a.y); v.veloz = Math.max(v.veloz, a.va); v.g = Math.max(v.g, a.nz ?? 1); v.gm = Math.min(v.gm, a.nz ?? 1); v.calor = Math.max(v.calor, a.temperatura); v.dist += Math.abs(a.x - v.x); v.x = a.x;
    let d = a.theta - v.th; v.th = a.theta; if (Math.abs(d) < 1 && !a.enSuelo) { v.vuelta = v.vuelta * d < 0 && Math.abs(d) > 0.004 ? 0 : v.vuelta + d; if (Math.abs(v.vuelta) > 6.2) { v.vuelta = 0; this.sellar('rulo'); } } else v.vuelta = 0;
    if (a.va * 3.6 > 700) this.sellar('setec'); if (a.y > 8000) this.sellar('techo');
    const h = a.alturaRuedas; if (!a.enSuelo && a.tiempoEnAire > 6) { if (h < 12 && a.va > 90) this.peor('bajo', a, 6); if (a._sep > 0.4 && h < 250) this.peor('perdida', a, 6); } if ((a.nz ?? 1) > 7) this.peor('g', a, 6);
    if ((v.sig -= dt) <= 0) { v.sig = 0.25; if (v.m.length < 2400) v.m.push([Math.round(a.x), r1(a.y), Math.round(a.theta * 100) / 100, Math.round(a.mando.acelerador * 100), Math.round(a.mando.cabeceo * 100), (a.mando.tren ? 1 : 0) + a.mando.flaps * 2, Math.round(a.phi * 10) / 10]); }
  }
  peor(que, a, sep) { const L = this.v.peor; if (L.length < 24 && !(L.length && L.at(-1).q === que && this.v.t - L.at(-1).t < sep)) L.push({ q: que, t: r1(this.v.t), x: Math.round(a.x), h: r1(a.alturaRuedas) }); }
  atras(t) { const v = this.v; if (!v) return; this.v.atras++; v.vuelta = 0; v.m.length = Math.min(v.m.length, Math.ceil(t / 0.25)); v.t = t; } // el choque borra lo que vino después
  salto() { this.v?.saltos.push(this.v.m.length); if (this.v) this.v.vuelta = 0; } // el avión cambió de lugar: la línea no une esos dos puntos
  sellar(id) { if (this.sellos[id]) return; this.sellos[id] = Date.now(); this.v?.nuevos.push(id); this.alSellar?.(SELLOS.find((s) => s.id === id)); }
  cerrar(a, ap, n) {
    const v = this.v; if (!v) return null; this.v = null; const p = PISTA(a.x), c = v.ctx, L = v.m, k = Math.max(1, L.length / 70), linea = []; for (let i = 0; i < L.length; i += k) linea.push(L[Math.floor(i)][0], Math.round(L[Math.floor(i)][1])); if (L.length) linea.push(L.at(-1)[0], Math.round(L.at(-1)[1]));
    this.v = v; if (p && !a.roto.tren && !a.roto.helice) { this.sellar('solo'); if (Math.abs(ap.vs) < 1) this.sellar('pluma'); if (p !== PISTAS[0]) this.sellar('condor'); if (c.cae) this.sellar('agua'); if (c.noche) this.sellar('noche'); if (a.kW < 5) this.sellar('planeo'); } this.v = null;
    this.n++; this.seg += v.t; this.mejor = Math.max(this.mejor, n); const far = Math.max(...L.map((q) => Math.abs(q[0] - 900))); const fx = L.find((q) => Math.abs(q[0] - 900) === far); if (fx && (!this.lejos || far > Math.abs(this.lejos - 900))) this.lejos = fx[0];
    const f = { n: this.n, f: Date.now(), de: v.de, a: NOMBRE(a.x), seg: Math.round(v.t), alto: Math.round(v.alto), veloz: Math.round(v.veloz * 3.6), g: r1(v.g), km: r1(v.dist / 1000), nafta: Math.round(a.d.capacidadCombustible ? (1 - a.combustible / a.d.capacidadCombustible) * 100 : 0), nota: n, vs: r1(Math.abs(ap.vs)), vt: Math.round(ap.v * 3.6), reb: ap.rebotes, atras: v.atras, l: linea, s: v.nuevos, m: this.anotacion(v, a, ap, p) };
    this.vuelos.push(f); this.vuelos = this.vuelos.slice(-40); if (!leer(PRIMERO)) poner(PRIMERO, { f: f.f, de: v.de, paso: 0.25, m: v.m, peor: v.peor, atras: v.atras, saltos: v.saltos, clima: c.clima, tiempo: c.tiempo, hora: c.hora, toque: { vs: r1(ap.vs), v: r1(ap.v), x: Math.round(ap.x), reb: ap.rebotes } }); this.guardar(); return f;
  }
  // Lo que el mecánico escribe al pie: mira el avión, no a vos. No repite una frase hasta gastar las otras
  anotacion(v, a, ap, p) {
    const vs = Math.abs(ap.vs), L = [], x = (...t) => L.push(...t);
    if (a.roto.tren) x('Dos días de chapa. Traé mate.', 'El tren viene en tren. Una semana.'); else if (a.roto.helice) x('Hélice doblada. Queda una.'); else if (a.roto.motor) x('Biela por la ventana. La guardé.'); else if (a.roto.flaps) x('Flaps doblados. Hay un cartel con la velocidad.');
    else { if (vs > 2.4) x('El amortiguador perdió aceite. Ya sabés por qué.', 'Se corrió un remache del tren. Lo oí desde acá.'); if (ap.rebotes) x(`Rebotó ${ap.rebotes === 1 ? 'una vez' : ap.rebotes + ' veces'}. Llegabas rápido.`, 'Esperá a que se canse. Después apoyá.'); if (v.g > 6.5) x('El ala tiene arrugas nuevas.', 'Aflojó tornillos hasta la cola.'); if (v.calor > 114) x('Hirvió. El agua también se paga.'); if (v.veloz > a.d.vne * 0.97) x('Pintura levantada en el borde del ala.'); if (v.peor.some((q) => q.q === 'bajo')) x('Pasto en la toma de aire. Pasto.'); if (!p) x('Barro hasta en el asiento.'); if (!L.length && vs < 1.1) x('Hoy no hubo que mirar el tren.', 'Las gomas, igual que ayer.'); if (!L.length) x('Cambié una bujía. No era la que sonaba.', 'Saqué un nido de la toma de aire.', 'Aceite bien. Limpiá el vidrio.', 'Pierde una gota. Siempre perdió una gota.', 'Conté las tuercas. Están todas.', 'La goma izquierda, para otra semana.'); }
    const libres = L.filter((t) => !this.notas.includes(t)), t = (libres.length ? libres : L)[0]; this.notas = [...this.notas.filter((q) => q !== t), t].slice(-9); return t;
  }
}

// ————— Volver un momento atrás —————
const COPIA = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === 'object' ? COPIA(v) : v]));
export class Memoria {
  constructor() { this.L = []; this.t = 0; this.seguidos = 0; this.ult = -99; }
  limpiar() { this.L = []; this.t = 0; this.seguidos = 0; this.ult = -99; }
  paso(a, dt, extra) { this.t += dt; if (a.estrellado || a.roto.ala || (this.L.length && this.t - this.L.at(-1).t < 0.5)) return; const o = {}; for (const [k, v] of Object.entries(a)) { if (k === 'd' || k === 'e' || k === 'eventos' || typeof v === 'function') continue; if (v === null || typeof v !== 'object') o[k] = v; else if (k === 'mando' || k === 'rueda' || k === 'roto' || k === 'aire') o[k] = COPIA(v); } this.L.push({ t: this.t, o, extra: extra() }); if (this.L.length > 90) this.L.shift(); }
  // Unos segundos; si te volvés a estrellar enseguida, bastante más. Nunca a un lugar sin salida
  volver(a) {
    this.seguidos = this.t - this.ult < 14 ? this.seguidos + 1 : 0; const meta = this.t - [7, 14, 24, 40][Math.min(3, this.seguidos)]; let i = this.L.length - 1; while (i > 0 && this.L[i].t > meta) i--;
    const sano = (q) => { const o = q.o, h = o.y - suelo(o.x); return o.enSuelo || (h > 25 && (o.vy > -12 || h > -o.vy * 7)) || (o.vy > -5 && o.vx * o.vx > 1800); }; while (i > 0 && !sano(this.L[i])) i--; const s = this.L[i]; if (!s) return null;
    this.L.length = i + 1; for (const [k, v] of Object.entries(s.o)) { if (v && typeof v === 'object') a[k] = Object.assign(a[k] && typeof a[k] === 'object' ? a[k] : {}, COPIA(v)); else a[k] = v; } a.eventos.length = 0; this.t = s.t; this.ult = s.t; return s;
  }
}
