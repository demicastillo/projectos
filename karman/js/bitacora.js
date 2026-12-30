// La memoria del juego: opciones, vuelos anotados, sellos y el primer vuelo entero.
import { PISTAS, suelo } from './mundo/relieve.js';
const CLAVE = 'karman', PRIMERO = 'karman-primero', lim = (v, a, b) => Math.min(b, Math.max(a, v)), r1 = (v) => Math.round(v * 10) / 10;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// Cada medalla se gana entendiendo algo de física
export const MEDALLAS = [
  { id: 'corta', t: 'Pista corta', d: 'Frená en menos de 350 metros desde que tocás', f: (v, a, ap) => ap && PISTA(a.x) && Math.abs(a.x - ap.x) < 350 && !a.roto.tren },
  { id: 'eficiente', t: 'Gota a gota', d: 'Volá 40 km con menos del 6 % de la nafta', f: (v, a) => v.dist > 40000 && a.d.tipoMotor === 'helice' && v.gasto < 0.06 },
  { id: 'planeo', t: 'Diez a uno', d: 'Planeá 10 km seguidos con el motor al mínimo', f: (v) => v.planea > 10000 },
  { id: 'cero', t: 'Sin peso', d: 'Sostené casi 0 G durante 6 segundos seguidos', f: (v) => v.cero > 6 },
  { id: 'seis', t: 'Plomo', d: 'Pasá los 6 G sin desmayarte', f: (v) => v.g > 6 && !v.desmayo },
  { id: 'lento', t: 'Colgado de la hélice', d: 'Diez segundos volando apenas por encima de la pérdida', f: (v) => v.lento > 10 },
  { id: 'sonido', t: 'La barrera', d: 'Llegá a Mach 0,9', f: (v) => v.mach > 0.9 },
  { id: 'suelo', t: 'Colchón de aire', d: 'Volá 1.500 metros seguidos a menos de 5 metros del piso', f: (v) => v.rasa > 1500 },
  { id: 'hielo', t: 'Escarcha', d: 'Volvé con hielo en las alas', f: (v, a, ap) => ap && v.hielo > 0.3 && PISTA(a.x) },
  { id: 'doce', t: 'Estratósfera', d: 'Subí a 12.000 metros', f: (v) => v.alto > 12000 },
  { id: 'agua', t: 'Pato', d: 'Acuatizá en el lago', f: (v, a, ap) => ap && a.enAgua },
  { id: 'nieve', t: 'Huella', d: 'Aterrizá en el glaciar', f: (v, a, ap) => ap && PISTA(a.x)?.id === 'glaciar' },
  { id: 'as', t: 'As', d: 'Derribá cinco aviones en un solo combate' }, { id: 'pickle', t: 'En el pañuelo', d: 'Una bomba a menos de 15 metros del blanco' },
  { id: 'gancho', t: 'Enganchado', d: 'Aterrizá en el portaaviones' }, { id: 'represa', t: 'Sapito', d: 'Abrí la represa con la bomba que rebota' }, { id: 'escalera', t: 'Arriba de todo', d: 'Vencé a los seis ases' }, { id: 'globos', t: 'Los doce globos', d: 'Reventá los globos escondidos en vuelo libre' },
  { id: 'karman', t: 'Cien kilómetros', d: 'Mandá un cohete por encima de la línea' }, { id: 'orbita', t: 'Una vuelta entera', d: 'Poné algo en órbita' }, { id: 'parado', t: 'De pie', d: 'Aterrizá un cohete parado' }, { id: 'vuelta', t: 'Ida y vuelta', d: 'Volvé de la órbita entero' },
];
export const SELLOS = [
  { id: 'solo', t: 'Solo', p: 'Aterrizar en una pista' }, { id: 'pluma', t: 'Pluma', p: 'Que ni se sienta' }, { id: 'condor', t: 'El Cóndor', p: 'Bajar en El Cóndor' }, { id: 'agua', t: 'Mojado', p: 'Con lluvia o nieve' },
  { id: 'noche', t: 'De noche', p: 'Aterrizar de noche' }, { id: 'rulo', t: 'Rulo', p: 'Una vuelta entera' }, { id: 'setec', t: '700', p: '700 kilómetros por hora' }, { id: 'techo', t: '8.000', p: 'Subir a 8.000 metros' }, { id: 'planeo', t: 'Sin motor', p: 'Aterrizar sin motor' },
];
const PISTA = (x) => PISTAS.find((p) => x > p.x0 - 60 && x < p.x1 + 60), NOMBRE = (x) => { const p = PISTA(x); return p ? p.nombre : 'Campo'; };

export class Bitacora {
  constructor() { const m = leer(CLAVE) || {}; this.op = m.op || {}; if (!m.op) for (const k of ['manejo', 'palanca']) if (m[k]) this.op[k] = m[k]; this.mejor = m.mejor || 0; this.vuelos = Array.isArray(m.vuelos) ? m.vuelos : []; this.sellos = m.sellos || {}; this.n = m.n || this.vuelos.length; this.seg = m.seg || 0; this.lejos = m.lejos || null; this.notas = m.notas || []; this.x = Object.assign({ pesos: 0, medallas: {}, records: {}, fotos: [], mejoras: {}, estrellas: {}, globos: {}, tablon: null, ases: 0, lin: {}, dia: {}, atras: 0, hechos: {} }, m.x); this.v = null; }
  guardar() { const { op, mejor, sellos, n, seg, lejos, notas, x } = this; let vuelos = this.vuelos.slice(-40); while (!poner(CLAVE, { op, mejor, vuelos, sellos, n, seg, lejos, notas, x }) && vuelos.length > 4) { if (x.fotos.length > 3) x.fotos.shift(); else vuelos = vuelos.slice(8); } }
  caidas() { this.x.atras++; } foto(d) { const f = this.x.fotos; f.push({ d, f: Date.now() }); while (f.length > 14) f.shift(); this.guardar(); }
  // Lo que deja una misión: plata, gente ayudada, récords
  premiar(m, r, J) {
    const x = this.x, D = [], k = m?.id; let sello = false; if (r.pesos) { x.pesos += r.pesos; D.push([r.pesos > 0 ? 'Cobraste' : 'Pagaste', `${Math.abs(r.pesos)} pesos`]); }  if (k) x.hechos[k] = (x.hechos[k] || 0) + 1;
    if (r.marca !== undefined && k) { const a = x.records[k], menor = m.menor !== false; if (a === undefined || (menor ? r.marca < a : r.marca > a)) { x.records[k] = r.marca; if (a !== undefined) D.push(['Récord', 'nuevo']); sello = true; } else D.push(['Tu récord', m.escribe ? m.escribe(a) : String(a)]); }
    if (r.estrellas !== undefined && k && r.estrellas > (x.estrellas[k] ?? -1)) { x.estrellas[k] = r.estrellas; if (r.estrellas === 3) sello = true; }
    if (m?.delDia) { const h = m.delDia; if (!x.dia[h]) { x.dia[h] = 1; x.pesos += 100; D.push(['Trabajo del día', '100 pesos más']); const ks = Object.keys(x.dia).sort(); while (ks.length > 40) delete x.dia[ks.shift()]; } }
    for (const q of this.nuevas || []) { D.push(['Medalla', q.t]); sello = true; } this.nuevas = []; this.guardar(); return { datos: D, sello };
  }
  medalla(id) { const q = MEDALLAS.find((e) => e.id === id); if (!q || this.x.medallas[id]) return; this.x.medallas[id] = Date.now(); (this.nuevas ||= []).push(q); }
  get primero() { return leer(PRIMERO); }

  // ————— Un vuelo —————
  empezar(a, ctx) { this.v = { ctx, t: 0, sig: 0, m: [], x0: a.x, de: ctx.salida === 'aire' ? 'En el aire' : NOMBRE(a.x), alto: 0, veloz: 0, g: 1, gm: 1, calor: 0, peor: [], vuelta: 0, th: a.theta, atras: 0, dist: 0, x: a.x, nuevos: [], saltos: [], avion: a.d.nombre, nafta0: a.combustible, gasto: 0, planea: 0, plA: 0, cero: 0, ceA: 0, lento: 0, leA: 0, rasa: 0, raA: 0, mach: 0, hielo: 0, desmayo: false }; }
  paso(a, dt) {
    const v = this.v; if (!v || a.estrellado) return; v.t += dt; v.alto = Math.max(v.alto, a.y); v.veloz = Math.max(v.veloz, a.va); v.g = Math.max(v.g, a.nz ?? 1); v.gm = Math.min(v.gm, a.nz ?? 1); v.calor = Math.max(v.calor, a.temperatura); v.dist += Math.abs(a.x - v.x); const dx = Math.abs(a.x - v.x); v.x = a.x; const aire = !a.enSuelo, cap = a.d.capacidadCombustible || 1; v.gasto = (v.nafta0 - a.combustible) / cap; v.mach = Math.max(v.mach, a.mach || 0); v.hielo = Math.max(v.hielo, a.hielo || 0); if (a.desmayado) v.desmayo = true;
    const cont = (n, m, si, q) => { v[m] = si ? v[m] + q : 0; if (v[m] > v[n]) v[n] = v[m]; }; if (dx < 400) { cont('planea', 'plA', aire && a.mando.acelerador < 0.03 && a.d.tipoMotor !== 'ninguno', dx); cont('rasa', 'raA', aire && a.alturaRuedas < 5 && a.va > 30, dx); } cont('cero', 'ceA', aire && !a.giro && Math.abs(a.nz ?? 1) < 0.2, dt); cont('lento', 'leA', aire && a.alturaRuedas > 20 && a.ias < (a.d.velocidades.perdida || a.d.velocidades.aproximacion * 0.78) * 1.12 && (a._sep || 0) < 0.35, dt);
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
    const pago = ap || { vs: 0, v: 0, x: a.x, rebotes: 0 }; this.v = v; for (const q of MEDALLAS) if (q.f?.(v, a, ap)) this.medalla(q.id); if (ap && p && !a.roto.tren && !a.roto.helice) { this.sellar('solo'); if (Math.abs(ap.vs) < 1) this.sellar('pluma'); if (p.id === 'condor') this.sellar('condor'); if (c.cae) this.sellar('agua'); if (c.noche) this.sellar('noche'); if (a.kW < 5) this.sellar('planeo'); } this.v = null;
    ap = pago; this.n++; this.seg += v.t; if (n !== null) this.mejor = Math.max(this.mejor, n); const far = Math.max(...L.map((q) => Math.abs(q[0] - 900))); const fx = L.find((q) => Math.abs(q[0] - 900) === far); if (fx && (!this.lejos || far > Math.abs(this.lejos - 900))) this.lejos = fx[0];
    const f = { n: this.n, f: Date.now(), de: v.de, a: NOMBRE(a.x), seg: Math.round(v.t), alto: Math.round(v.alto), veloz: Math.round(v.veloz * 3.6), g: r1(v.g), km: r1(v.dist / 1000), nafta: Math.round(a.d.capacidadCombustible ? (1 - a.combustible / a.d.capacidadCombustible) * 100 : 0), nota: n, avion: v.avion, vs: r1(Math.abs(ap.vs)), vt: Math.round(ap.v * 3.6), reb: ap.rebotes, atras: v.atras, l: linea, s: v.nuevos, m: this.anotacion(v, a, ap, p) };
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
  limpiar() { this.m = null; this.L = []; this.t = 0; this.seguidos = 0; this.ult = -99; }
  foto(a) { const o = {}; for (const [k, v] of Object.entries(a)) { if (k === 'd' || k === 'e' || k === 'eventos' || typeof v === 'function') continue; if (v === null || typeof v !== 'object') o[k] = v; else if (k === 'mando' || k === 'rueda' || k === 'roto' || k === 'aire' || k === 'dano') o[k] = COPIA(v); } return o; }
  marcar(a, extra) { this.m = { t: this.t, o: this.foto(a), extra }; }
  poner(a, s) { for (const [k, v] of Object.entries(s.o)) { if (v && typeof v === 'object') a[k] = Object.assign(a[k] && typeof a[k] === 'object' ? a[k] : {}, COPIA(v)); else a[k] = v; } a.eventos.length = 0; return s; }
  alPaso(a) { if (!this.m) return null; this.L = []; this.t = this.m.t; return this.poner(a, this.m); }
  paso(a, dt, extra) { this.t += dt; if (a.estrellado || a.roto.ala || a.giro || (this.L.length && this.t - this.L.at(-1).t < 0.5)) return; this.L.push({ t: this.t, o: this.foto(a), extra: extra() }); if (this.L.length > 90) this.L.shift(); }
  // Unos segundos; si te volvés a estrellar enseguida, bastante más. Nunca a un lugar sin salida
  volver(a, entero) {
    this.seguidos = this.t < this.ult + 9 ? this.seguidos + 1 : 0; this.ult = this.t; if (this.seguidos > 3 && this.m) { this.seguidos = 0; this.ult = -99; return this.alPaso(a); } let meta = this.t - [7, 14, 24, 40][Math.min(3, this.seguidos)]; const mal = (q) => q.o.roto.helice || (entero && q.o.roto.tren), b = this.L.find(mal); if (b) meta = Math.min(meta, b.t - 9); if (this.L.length && mal(this.L[0])) return this.alPaso(a); let i = this.L.length - 1; while (i > 0 && this.L[i].t > meta) i--;
    const sano = (q) => { const o = q.o, h = o.y - suelo(o.x); return o.enSuelo || (h > 25 && (o.vy > -12 || h > -o.vy * 7)) || (o.vy > -5 && o.vx * o.vx > 1800); }; while (i > 0 && !sano(this.L[i])) i--; const s = this.L[i]; if (!s) return null;
    this.L.length = i + 1; for (const [k, v] of Object.entries(s.o)) { if (v && typeof v === 'object') a[k] = Object.assign(a[k] && typeof a[k] === 'object' ? a[k] : {}, COPIA(v)); else a[k] = v; } a.eventos.length = 0; this.t = s.t; return s;
  }
}
