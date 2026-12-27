// Las hojas del hangar: elegir avión, la libreta, el mapa, el taller y las opciones. Y preparar cada salida.
import { RAREZAS, DE_LA_HISTORIA } from './rarezas.js';
import { h, fila, boton, lista, tabla } from './hoja.js';
import { FLOTA } from './fisica/flota.js';
import { MEDALLAS, SELLOS } from './bitacora.js';
import { ESCUELA, CARRERAS, carrera, encargo, delDia, hoy, RELOJ, basicas } from './misiones.js';
import { COMBATES } from './combate.js';
import { BOMBARDEOS } from './bombardero.js';
import { Cohetes, COHETES } from './cohetes.js';
import { sortear, revisar } from './revision.js';
import { azar, lineasParte } from './parte.js';
const p = (t, c = 'texto') => h('p', { class: c }, t), FECHA = (f) => new Date(f).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
// Para elegir avión: nombre, qué se siente al volarlo
export const HANGAR = [['p51d', 'P-51D Mustang', 'El Pampero. Rápido y noble'], ['pa11', 'Piper PA-11', 'Lento, liviano, perdona todo'], ['pa11f', 'Piper con flotadores', 'Sale y baja en el lago'], ['pa11e', 'Piper con esquíes', 'Para la nieve del glaciar'], ['spitfire', 'Spitfire', 'Gira más cerrado que nadie'], ['bf109', 'Bf 109', 'Trepa bien y pierde de golpe'], ['fw190', 'Fw 190', 'Rola rápido y pesa'], ['dc3', 'DC-3', 'Carga de todo, sin apuro'], ['catalina', 'Catalina', 'Barco con alas'], ['lincoln', 'Avro Lincoln', 'Cuatro motores y mucha inercia'], ['meteor', 'Gloster Meteor', 'Dos reactores, tarda en acelerar'], ['pulqui', 'Pulqui II', 'Ala en flecha, 1.000 km/h'], ['planeador', 'Clen Antú', 'Ala volante sin motor']];
const NIVEL = (d) => ({ kmh: Math.round(d.vne * 3.6 / 10) * 10 });

export class Paneles {
  constructor(k) { Object.assign(this, k); this.coh = new Cohetes(k); this.dec = {}; }
  get x() { return this.bit.x; }
  volver() { if (this.pantalla() === 'hangar') this.ir('general'); }
  abrir(k, tab) { if (k === 'avion') this.volarP(tab); else if (k === 'libreta') this.libreta(tab); else if (k === 'mapa') this.mapa(tab); else if (k === 'banco') this.taller(tab); }
  poner(k, v, luego) { this.op[k] = v; this.cambio(k); luego(); }

  // ————— El avión —————
  volarP(tab = 'avion') {
    const o = this.op, re = (t = tab) => this.volarP(t), F = (n, k, ops) => fila(n, ops, o[k], (v) => this.poner(k, v, re)); let cuerpo; const d = FLOTA[o.avion];
    if (tab === 'avion') cuerpo = [lista(HANGAR.map(([id, n, t]) => ({ n, d: `${t}. ${NIVEL(FLOTA[id]).kmh} km/h`, nota: this.x.taller[id] > 45 ? 'gastado' : '', elegido: o.avion === id, f: () => { o.avion = id; this.bit.guardar(); this.son.clic(); re(); } })))];
    else cuerpo = [F('Salida', 'salida', [['pista', 'En la pista'], ['aire', 'En el aire'], ['final', 'Llegando'], ['condor', 'El Cóndor']]), F('Hora', 'hora', [['amanecer', 'Amanecer'], ['manana', 'Mañana'], ['tarde', 'Tarde'], ['ocaso', 'Ocaso'], ['noche', 'Noche']]), F('Cielo', 'tiempo', [['despejado', 'Despejado'], ['nublado', 'Nublado'], ['lluvia', 'Lluvia'], ['nieve', 'Nieve']]), F('Viento', 'clima', [['calmo', 'Calmo'], ['brisa', 'Brisa'], ['ventoso', 'Fuerte']]), F('Combustible', 'nafta', [[0.25, 'Un cuarto'], [0.5, 'Medio'], [1, 'Lleno']]), F('Manejo', 'manejo', [['asistido', 'Asistido'], ['realista', 'Realista']])];
    this.hoja.abrir({ titulo: 'Volar', sub: d.nombre, pestanas: [['avion', 'Avión'], ['cond', 'Condiciones']], pestana: tab, alCambiar: re, cuerpo, alCerrar: () => this.volver(), pie: [boton('Salir a volar', () => this.volar('libre'), true), boton('Revisar antes', () => this.revisarLibre()), p(this.bit.sellos.solo ? '' : 'Si es la primera vez, en el mapa está la escuela.', '')] });
  }
  async revisarLibre() { const id = this.op.avion, L = sortear(FLOTA[id], Math.random, (this.x.taller[id] || 0) / 100); this.hoja.cerrar(true); const q = await revisar(this.dia, id, L); this.volar({ ...basicas.libre(this.op), modo: 'libre', fallas: q || [], titulo: 'Vuelo libre' }); }

  // ————— El mapa —————
  mapa(tab = this.tm || 'enc') {
    this.tm = tab; const re = (t) => this.mapa(t), x = this.x, rec = (id, f = String) => (x.records[id] !== undefined ? f(x.records[id]) : ''); let L, pie = [];
    if (tab === 'enc') {
      const base = (x.nEnc ||= 1), hd = hoy(), d = delDia(), ya = x.dia[hd], uno = (e, nota) => ({ n: e.titulo, d: `${e.quien[0]}, ${e.quien[1]}. ${FLOTA[e.avion].nombre}`, nota, f: () => this.preparar(e) });
      const O = []; for (let i = 0, s = base * 7; O.length < 5; i++, s++) { const e = encargo(s); if (!O.some((q) => q.clase === e.clase)) O.push(e); }
      L = [p('Encargo del día', 'sub'), lista([uno(d, ya ? 'hecho' : '+100')]), p('Lo que pide el pueblo', 'sub'), lista(O.map((e) => uno(e, `$ ${e.pago}`)))]; pie = [p(`Tenés ${x.pesos} pesos. Ayudaste a ${x.ayudas.length} ${x.ayudas.length === 1 ? 'persona' : 'personas'}.`, ''), boton('Ver otros', () => { x.nEnc++; this.bit.guardar(); this.son.hoja(); re('enc'); })];
    } else if (tab === 'esc') L = [lista(ESCUELA.map((e) => ({ n: e.titulo, d: e.d, nota: x.hechos[e.id] || (e.basica && this.bit.sellos.solo) ? 'bien' : '', f: () => this.volar(e.basica || { ...e }) })))];
    else if (tab === 'car') L = [lista(CARRERAS.map((c) => ({ n: c.titulo, d: `${c.d}. Oro: ${RELOJ(c.oro)}`, dib: perfil(c), nota: rec(c.id, RELOJ), f: () => this.volar(carrera(c, this.bit)) })))];
    else if (tab === 'com') L = [lista(COMBATES.map((c) => ({ n: c.titulo, d: `${c.d}. ${FLOTA[c.avion].nombre}`, nota: x.hechos[c.id] ? 'bien' : '', f: () => this.preparar(c) })))];
    else if (tab === 'bom') L = [p('Un país que no existe y un polígono de pruebas. Cargar, llegar, calcular la caída y escapar a tiempo.'), lista(BOMBARDEOS.map((c) => ({ n: c.titulo, d: c.d, nota: rec(c.id, (v) => `${v} m`), f: () => this.preparar(c) })))];
    else L = [lista(COHETES.map((c) => ({ n: c.titulo, d: c.d, nota: x.hechos[c.id] ? 'bien' : '', f: () => this.coh.abrir(c, () => this.mapa('coh')) })))];
    this.hoja.abrir({ titulo: 'Qué hay para hacer', sub: '', pestanas: [['enc', 'Encargos'], ['esc', 'Escuela'], ['car', 'Carreras'], ['com', 'Combate'], ['bom', 'Bombardero'], ['coh', 'Cohetes']], pestana: tab, alCambiar: re, cuerpo: L, pie, alCerrar: () => this.volver() });
  }
  // ————— Preparar una salida: pedido, parte, decisiones y revisión —————
  preparar(e, volver) {
    const d = {}; for (const q of e.dec || []) d[q.k] = q.ops[0][0]; const atras = volver || (() => this.mapa()); let oyo = false;
    const pinta = () => this.hoja.abrir({ titulo: e.titulo, sub: e.quien ? `Lo pide ${e.quien[0]}` : FLOTA[e.avion].nombre, cuerpo: [p(e.pide || e.d || '', 'mano'), ...(e.parte ? [h('div', { class: 'fila' }, h('b', {}, 'El tiempo'), h('div', {}, boton(oyo ? 'Escuchar de nuevo' : 'Escuchar el parte', () => { oyo = true; this.parte(e.parte); pinta(); })))] : []), ...(e.dec || []).flatMap((q) => [fila(q.n, q.ops, d[q.k], (v) => { d[q.k] = v; this.son.clic(); pinta(); }), q.nota ? p(q.nota, 'nota') : null]), p(`Avión: ${FLOTA[e.avion].nombre}`, 'nota')],
      pie: [boton('Revisar el avión', () => salir(true), true), boton('Salir sin revisar', () => salir(false)), boton('Volver', () => { this.voces.callar(); atras(); })], alCerrar: () => { this.voces.callar(); this.volver(); } });
    const salir = async (rev) => { this.voces.callar(); this.hoja.cerrar(true); const L = e.fallas || sortear(FLOTA[e.avion], Math.random, (this.x.taller[e.avion] || 0) / 100); const q = rev ? await revisar(this.dia, e.avion, L) : L; const m = e.armar(d); m.fallas = q || []; if (e.semilla !== undefined && !m.delDia) m.alGanar = (J) => { this.x.nEnc++; }; this.volar(m); };
    pinta();
  }
  parte(t, hora = 'siete') { this.voces.callar(); const p = this.x.parte, cola = p ? ['Que te sea leve.', 'Abríguese el que salga.', 'Eso es todo.'][p.z] ?? '' : undefined; for (const l of lineasParte(t, hora, cola)) this.voces.di(p ? 'yo' : 'paso', l, { aire: true }); }

  // ————— La libreta —————
  libreta(tab = this.tl || 'hist') {
    this.tl = tab; const re = (t) => this.libreta(t), b = this.bit, x = this.x; let L, pie = [];
    if (tab === 'hist') { [L, pie] = this.historia ? this.historia.hoja(re) : [[p('')], []]; }
    else if (tab === 'vue') L = b.vuelos.length ? [p(`${b.n} vuelos, ${(b.seg / 3600).toFixed(1).replace('.', ',')} horas en el aire`, 'sub'), tabla([...b.vuelos].reverse().slice(0, 25).map((v) => [`${v.n}. ${v.avion || 'P-51D'}. ${v.de}, ${v.a}. ${RELOJ(v.seg).slice(0, -2)} min, ${v.veloz} km/h, ${v.g} G`, v.m || '']))] : [p('Todavía no hay nada anotado. La libreta se llena volando.')];
    else if (tab === 'med') L = [lista(MEDALLAS.map((m) => ({ n: m.t, d: m.d, sello: 1, nota: x.medallas[m.id] ? FECHA(x.medallas[m.id]) : '', cerrado: !x.medallas[m.id], f: () => {} })))];
    else if (tab === 'sel') L = [lista(SELLOS.map((s) => ({ n: s.t, d: s.p, sello: 1, nota: b.sellos[s.id] ? FECHA(b.sellos[s.id]) : '', cerrado: !b.sellos[s.id], f: () => {} })))];
    else if (tab === 'fot') L = x.fotos.length ? [h('div', { class: 'fotos' }, [...x.fotos].reverse().map((f, i) => h('figure', { style: `--g:${(i * 37 % 7 - 3) * 0.5}deg` }, h('img', { src: f.d, alt: `Foto del ${FECHA(f.f)}` }), h('figcaption', {}, FECHA(f.f)))))] : [p('Acá se pegan las fotos. En pleno vuelo: pausa, Modo foto.')];
    else if (tab === 'rec') { const N = [...CARRERAS.map((c) => [c.id, c.titulo, RELOJ]), ...COMBATES.map((c) => [c.id, c.titulo, (v) => `${v} derribos`]), ...BOMBARDEOS.map((c) => [c.id, c.titulo, (v) => `${v} m`]), ...COHETES.map((c) => [c.id, c.titulo, c.escribe || String])].filter(([id]) => x.records[id] !== undefined); L = N.length ? [tabla(N.map(([id, n, f]) => [n, f(x.records[id])]))] : [p('Los récords salen de las carreras, los combates, las bombas y los cohetes.')]; }
    else L = [p(x.dial.length ? 'Señales que ya encontraste, y dónde buscar las otras.' : 'En la radio del hangar hay más de lo que parece. Movela despacio.', 'sub'), lista([...RAREZAS.map((r) => (x.dial.includes(r.id) ? { n: r.n, d: '', nota: 'oída', f: () => {} } : { n: r.p, d: '', nota: '', cerrado: true, f: () => {} })), ...x.dial.filter((i) => DE_LA_HISTORIA[i]).map((i) => ({ n: DE_LA_HISTORIA[i], d: '', nota: 'oída', f: () => {} }))])];
    this.hoja.abrir({ titulo: 'Libreta', sub: x.pj?.nombre || '', pestanas: [['hist', 'Historia'], ['vue', 'Vuelos'], ['sel', 'Sellos'], ['med', 'Medallas'], ['fot', 'Fotos'], ['rec', 'Récords'], ['dia', 'Dial']], pestana: tab, alCambiar: re, cuerpo: L, pie, alCerrar: () => this.volver() });
  }

  // ————— Taller —————
  taller(tab = 'pin') {
    const x = this.x, re = (t) => this.taller(t), o = this.op; let L, pie = [];
    if (tab === 'pin') L = [p('El Mustang. Tocá un color y mirá cómo se seca.'), lista(this.pap.pinturas.map((q, i) => ({ n: q.n, d: '', dib: h('i', { class: 'dib bote', style: `background:#${q.c.toString(16).padStart(6, '0')}` }), nota: o.pintura === i ? 'puesta' : '', elegido: o.pintura === i, f: () => { this.hoja.cerrar(true); this.pintar(i); } })))];
    else if (tab === 'rep') { const G = HANGAR.map(([id, n]) => [id, n, Math.round(x.taller[id] || 0)]).sort((a, b) => b[2] - a[2]); L = [p('Los aterrizajes duros gastan el avión. Gastado, aparecen más fallas en la revisión.'), lista(G.map(([id, n, v]) => { const c = v * 3; return { n, d: v < 3 ? 'Como nuevo' : `Gastado ${v} %. Arreglarlo sale ${c} pesos`, nota: v < 3 ? '' : 'arreglar', cerrado: v < 3, f: () => { if (v < 3) return; if (x.pesos < c) { this.son.golpe(0.2, 90); return this.aviso(`Faltan ${c - x.pesos} pesos`); } x.pesos -= c; x.taller[id] = 0; this.bit.guardar(); this.son.llave(); re('rep'); } }; }))]; pie = [p(`Tenés ${x.pesos} pesos.`, '')]; }
    else if (tab === 'mej') { const T = x.mejoras ||= {}; L = [p('Para el Pampero, en vuelo libre y encargos. En las carreras y la escuela todos salen iguales.'), lista(MEJORAS.map((m) => ({ n: m.n, d: m.d, nota: T[m.id] ? 'puesto' : `$ ${m.c}`, sello: T[m.id], f: () => { if (T[m.id]) return; if (x.pesos < m.c) { this.son.golpe(0.2, 90); return this.aviso(`Faltan ${m.c - x.pesos} pesos`); } x.pesos -= m.c; T[m.id] = 1; this.bit.guardar(); this.son.llave(); re('mej'); } })))]; pie = [p(`Tenés ${x.pesos} pesos.`, '')]; }
    else L = [fila('Trompa', DIBUJOS.map((n, i) => [i, n]), o.dibujo || 0, (v) => { o.dibujo = v; this.bit.guardar(); this.son.soplete(0.6); this.arte?.(); re('dib'); }), fila('Parche', PARCHES.map((n, i) => [i, n]), o.parche || 0, (v) => { o.parche = v; this.bit.guardar(); this.son.clic(); this.arte?.(); re('dib'); }), p('El dibujo va en la trompa del Mustang. El parche, en la cola.', 'nota')];
    this.hoja.abrir({ titulo: 'Taller', sub: '', pestanas: [['pin', 'Pintura'], ['dib', 'Trompa y parche'], ['rep', 'Arreglos'], ['mej', 'Mejoras']], pestana: tab, alCambiar: re, cuerpo: L, pie, alCerrar: () => this.volver() });
  }
  aviso(t) { const f = document.querySelector('#hoja footer p'); if (f) f.textContent = t; }

  // ————— Opciones —————
  opciones() {
    const o = this.op, re = () => this.opciones(), F = (n, k, ops) => fila(n, ops, o[k], (v) => this.poner(k, v, re)); this.hoja.abrir({ titulo: 'Opciones', sub: '', cuerpo: [
      F('Sonido', 'sonido', [[1, 'Sí'], [0, 'No']]), F('Música', 'musica', [[1, 'Sí'], [0, 'No']]), F('Imagen', 'imagen', [['auto', 'Automática'], ['nitida', 'Nítida'], ['fluida', 'Fluida']]), F('Tablero', 'panel', [['completo', 'Completo'], ['limpio', 'Despejado']]), F('Palanca', 'palanca', [['avion', 'Como en un avión'], ['directa', 'Arriba sube']]), F('Motor con', 'mano', [['derecha', 'Pulgar izquierdo'], ['izquierda', 'Pulgar derecho']]), F('Manejo', 'manejo', [['asistido', 'Asistido'], ['realista', 'Realista']]) ], pie: [boton('Listo', () => this.hoja.cerrar(), true)], alCerrar: () => this.pausado() });
  }
}
export const MEJORAS = [{ id: 'frenos', n: 'Frenos nuevos', d: 'Para un tercio antes. Alcanza para El Cóndor cargado', c: 250 }, { id: 'pulido', n: 'Chapa pulida', d: 'Menos resistencia: más velocidad y menos nafta', c: 450 }, { id: 'helice', n: 'Hélice de cuatro palas nuevas', d: 'Muerde más aire al despegar', c: 700 }];
// Las puertas de una carrera, vistas de costado
const perfil = (c) => { const X = c.puertas.map((q) => q[0]), a = Math.min(...X), b = Math.max(...X), m = Math.max(...c.puertas.map((q) => q[2]), 200), P = c.puertas.map(([x, u, v]) => [4 + (x - a) / (b - a) * 82, 36 - (u + v) / 2 / m * 32]), s = document.createElement('i'); s.className = 'dib'; s.innerHTML = `<svg width="90" height="40" viewBox="0 0 90 40" aria-hidden="true"><path d="M0 39h90" stroke="#26241d" stroke-width="1.5"/><path d="M${P.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#a3261a" stroke-width="1.5"/>${P.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#1d2f55"/>`).join('')}</svg>`; return s; };
export const DIBUJOS = ['Nada', 'Tero', 'Dientes', 'Rayo', 'Yegua', 'Estrella'], PARCHES = ['Nada', 'Base Kármán', 'Sol', 'Cruz del Sur', 'Ojo'];
