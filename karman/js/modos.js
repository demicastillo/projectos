// Los nueve modos y lo que hay adentro de cada uno. El menú solo lee esta lista.
import { FLOTA, REALES } from './fisica/flota.js';
import { libre, opciones } from './libre.js';
import { BATALLAS } from './batallas.js';
import { BOMBAS_TODAS } from './ataques.js';
import { ESCUELA, CARRERAS, carrera, encargo, delDia, hoy, CLASES } from './misiones.js';
import { ATERRIZAJES } from './aterrizajes.js';
import { MARINA } from './marina.js';
import { COHETES } from './cohetes.js';
import { miles } from './util.js';
const estrellas = (n) => (n === undefined ? '' : '★'.repeat(n) + '☆'.repeat(3 - n));
export const CORTO = { p51d: 'Mustang', pa11: 'Piper', pa11f: 'Piper de agua', pa11e: 'Piper de nieve', dc3: 'Douglas DC-3', catalina: 'Catalina', spitfire: 'Spitfire', bf109: 'Bf 109', fw190: 'Fw 190', meteor: 'Meteor', pulqui: 'Pulqui II', lincoln: 'Lincoln', planeador: 'Planeador', tero: 'Tero II' };
const DE = {
  p51d: ['Caza, 1944', 'Rápido, noble y con nafta para cruzar medio país.'], spitfire: ['Caza, 1942', 'Gira en una baldosa. Nadie lo alcanza en una curva.'], bf109: ['Caza, 1943', 'Chico, trepador y de ala inquieta cuando va lento.'], fw190: ['Caza, 1944', 'Pega como un camión y gira en un toque.'],
  meteor: ['Reactor, 1947', 'Dos turbinas. Pesado al principio, imparable después.'], pulqui: ['Reactor, 1951', 'Ala en flecha, hecho en Córdoba. Mil por hora.'], pa11: ['Avioneta, 1947', 'Ciento veinte kilos de motor. Baja en cualquier potrero.'], pa11f: ['Avioneta, 1947', 'La misma, con zapatos para el lago.'], pa11e: ['Avioneta, 1947', 'La misma, con esquíes para el glaciar.'],
  dc3: ['Carguero, 1936', 'Lleva lo que le pongas. No se apura por nadie.'], catalina: ['Hidroavión, 1941', 'Baja en el agua y en la pista. Carga tres mil litros en doce segundos.'], lincoln: ['Bombardero, 1945', 'Cuatro motores y treinta y siete toneladas.'], planeador: ['Planeador, 1949', 'Sin motor. Baja un metro por cada treinta que avanza.'], tero: ['Avión cohete, 1951', 'Tres minutos de combustible y el cielo se pone negro.'],
};
const ORDEN = ['p51d', 'spitfire', 'pulqui', 'pa11', 'catalina', 'fw190', 'lincoln', 'planeador', 'tero', 'meteor', 'bf109', 'dc3', 'pa11f', 'pa11e'];
// Barras para comparar: velocidad, trepada, pérdida y aguante
export function numeros(id) {
  const d = FLOTA[id], R = REALES[id] || REALES[id.slice(0, 4)] || {}, v = R.max?.[0] || Math.round(d.vne * 3.6 * (d.tipoMotor === 'cohete' ? 2.2 : 0.85)), lento = R.perdida?.[1] || Math.round((d.velocidades.perdida || 40) * 3.6), g = d.gLimite;
  return [['Velocidad', `${miles(v)} km/h`, v / 1100], id === 'planeador' ? ['Planea', '30 a 1', 0.95] : ['Trepa', R.sube ? `${String(R.sube).replace('.', ',')} m/s` : 'casi vertical', (R.sube || 60) / 38], ['Vuela desde', `${lento} km/h`, 1 - lento / 230], ['Aguanta', `${String(g).replace('.', ',')} G`, g / 9]];
}
const lib = (id) => ({ id: 'libre-' + id, titulo: CORTO[id], nota: DE[id][0], nombre: FLOTA[id].nombre, d: DE[id][1], avion: id, dec: opciones(id), datos: numeros(id), armar: (o) => libre(id, o) });
const con = (L, k) => L.map((f) => { const r = k.bit.x.records[f.id], e = k.bit.x.estrellas[f.id]; return { ...f, nota: estrellas(e) || (r !== undefined || k.bit.x.hechos[f.id] ? 'hecho' : CORTO[f.avion] || ''), marca: r !== undefined ? `Tu récord: ${escribe(f, r)}` : '', hecho: e > 0 || !!k.bit.x.hechos[f.id] }; });
const escribe = (f, r) => { if (f.escribe) return f.escribe(r); try { const e = f.armar?.(porDefecto(f)).escribe; return e ? e(r) : String(r); } catch { return String(r); } };
export const porDefecto = (f) => Object.fromEntries((f.dec || []).map((q) => [q.k, q.ops[0][0]]));

// El tablón tiene seis trabajos. El que se hace deja su lugar a otro
function tablon(k) {
  const x = k.bit.x; if (!Array.isArray(x.tablon) || x.tablon.length < 6) { const L = CLASES.filter((c) => c !== delDia().clase).sort(() => Math.random() - 0.5); x.tablon = L.slice(0, 6).map((t) => [Math.floor(Math.random() * 1e6), t]); k.bit.guardar(); }
  const D = { ...delDia(), id: 'dia', hecho: !!x.dia[hoy()] }; const uno = (e, i) => ({ ...e, id: i < 0 ? 'dia' : 'tab-' + i, i, titulo: e.titulo, nota: i < 0 ? (D.hecho ? 'hecho, mañana hay otro' : `del día, ${e.pago + 100} pesos`) : `${e.pago} pesos`, d: `“${e.pide}” ${e.quien[0][0].toUpperCase() + e.quien[0].slice(1)}, ${e.quien[1]}.`, armar: (d) => { const m = e.armar(d), f = m.fin; if (i < 0) return m; return { ...m, fin: (J) => { x.tablon[i] = [Math.floor(Math.random() * 1e6), CLASES.filter((c) => !x.tablon.some((q) => q[1] === c))[Math.floor(Math.random() * Math.max(1, CLASES.length - 6))] || e.clase]; return f(J); } }; } });
  return [uno(D, -1), ...x.tablon.map(([s, t], i) => uno(encargo(s, t), i))];
}
export const MODOS = [
  { id: 'libre', n: 'Vuelo libre', fichas: () => ORDEN.map(lib) },
  { id: 'combate', n: 'Combate', fichas: (k) => con(BATALLAS, k) },
  { id: 'bombas', n: 'Bombardero', fichas: (k) => con(BOMBAS_TODAS, k) },
  { id: 'trabajos', n: 'Trabajos', fichas: tablon },
  { id: 'carreras', n: 'Carreras', fichas: (k) => con(CARRERAS.map((c) => ({ ...c, dec: [], armar: () => carrera(c, k.bit) })), k) },
  { id: 'aterrizajes', n: 'Aterrizajes', fichas: (k) => con(ATERRIZAJES, k) },
  { id: 'barco', n: 'Portaaviones', fichas: (k) => con(MARINA, k) },
  { id: 'cohetes', n: 'Cohetes', cohete: true, fichas: (k) => con(COHETES, k) },
  { id: 'escuela', n: 'Escuela', fichas: (k) => con(ESCUELA.map((e) => ({ ...e, dec: [], armar: () => e })), k).map((f) => ({ ...f, nota: f.hecho ? 'aprendida' : 'lección' })) },
];
