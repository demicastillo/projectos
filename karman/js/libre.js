// Vuelo libre: el avión que quieras, desde donde quieras. Lo que lleva colgado funciona, y el mundo tiene cosas para encontrar.
import { PISTAS, LAGO_X, suelo, AGUA } from './mundo/relieve.js';
import { FLOTA } from './fisica/flota.js';
import { Combate, ARMA } from './combate.js';
import { Panza } from './bombardero.js';
import { ondas } from './misiones.js';
import { ponerBarco, BARCO } from './barco.js';
const P = Object.fromEntries(PISTAS.map((p) => [p.id, p])), piso = (x) => Math.max(suelo(x), AGUA), CAZAS = ['p51d', 'spitfire', 'bf109', 'fw190', 'meteor', 'pulqui'];
// clase: qué lugares le sirven a cada avión
export const clase = (id) => { const d = FLOTA[id]; return id === 'planeador' ? 'planea' : d.tipoMotor === 'cohete' ? 'cohete' : id === 'pa11f' ? 'agua' : id === 'pa11e' ? 'nieve' : id === 'catalina' ? 'anfibio' : ['lincoln', 'dc3'].includes(id) ? 'grande' : id === 'pa11' ? 'chico' : ['meteor', 'pulqui'].includes(id) ? 'reactor' : 'caza'; };
const enPista = (id, s = 1) => ({ x: s > 0 ? P[id].x0 + 60 : P[id].x1 - 60, sentido: s });
const LUGARES = {
  pista: ['Base Kármán', 'asfalto, 1.800 m', () => enPista('karman')], final: ['Por aterrizar', 'a 4 km de la base', (d) => ({ x: -4400, y: 246, v: d.velocidades.aproximacion * 1.04, gama: -0.052, tren: 1, flaps: 2, motor: 0.3 })],
  aire: ['En el aire', 'a 900 m, sobre el lago', (d) => ({ x: 5200, y: 900, v: Math.max(d.velocidades.mejorSubida * 1.4, d.velocidades.aproximacion * 1.5), motor: 0.7 })], alto: ['Muy alto', 'a 6.000 m', (d) => ({ x: 3000, y: 6000, v: Math.max(d.velocidades.mejorSubida * 1.9, 95), motor: 0.9 })],
  condor: ['El Cóndor', 'pasto, 1.300 m', () => enPista('condor', -1)], nires: ['Los Ñires', 'pasto, en la sierra', () => enPista('nires')], paso: ['Paso del Viento', 'tierra, a 1.050 m', () => enPista('paso')], salar: ['El salar', 'sal, sin fin', () => enPista('salar')], barco: ['Portaaviones', 'mar abierto', () => ({ x: BARCO.x1 - 34, sentido: -1 })],
  lago: ['El lago', 'desde el agua', () => ({ x: LAGO_X[0] + 500 })], glaciar: ['El glaciar', 'nieve, a 1.660 m', () => enPista('glaciar')], sierra: ['Sobre la sierra', 'a 1.900 m, con ondas', () => ({ x: -9000, y: 1500, v: 27, sentido: 1 })], suelta: ['Desde un Lincoln', 'a 9.000 m', () => ({ x: 3000, y: 9000, v: 190, motor: 0.2 })],
};
const DONDE = { caza: ['pista', 'aire', 'final', 'barco', 'condor', 'salar', 'alto'], reactor: ['pista', 'aire', 'final', 'salar', 'alto'], grande: ['pista', 'aire', 'final', 'nires', 'condor', 'salar', 'alto'], chico: ['pista', 'aire', 'final', 'condor', 'nires', 'paso', 'salar'], anfibio: ['lago', 'pista', 'aire', 'final', 'salar'], agua: ['lago', 'aire'], nieve: ['glaciar', 'aire'], planea: ['sierra', 'aire'], cohete: ['pista', 'suelta'] };
const CUELGA = (id) => (CAZAS.includes(id) ? [['nada', 'Nada', 'liviano'], ['bombas', 'Dos bombas', 'de 250 kg'], ...(['meteor', 'pulqui'].includes(id) ? [['misiles', 'Misiles', 'cuatro, y bengalas']] : [])] : id === 'lincoln' ? [['nada', 'Nada', 'liviano'], ['comun', 'Diez bombas', 'de 500 kg'], ['a20', 'Atómica', '20 kilotones'], ['a100', 'Atómica', '100 kilotones'], ['a500', 'Atómica', '500 kilotones']] : null);
export const opciones = (id) => [
  { k: 'lugar', n: 'Salida', ops: DONDE[clase(id)].map((l) => [l, LUGARES[l][0], LUGARES[l][1]]) }, ...(CUELGA(id) ? [{ k: 'cuelga', n: 'Lleva', ops: CUELGA(id) }] : []), { k: 'cielo', n: 'En el cielo', ops: [['nadie', 'Nadie', 'todo tuyo'], ['trafico', 'Otros aviones', 'gente que va y viene'], ...(CAZAS.includes(id) ? [['enemigos', 'Enemigos', 'aparecen de a poco']] : [])] },
  { k: 'hora', n: 'Hora', ops: [['amanecer', 'Amanecer'], ['manana', 'Mañana'], ['tarde', 'Tarde'], ['ocaso', 'Atardecer'], ['noche', 'Noche']] }, { k: 'tiempo', n: 'Tiempo', ops: [['despejado', 'Despejado'], ['nublado', 'Nublado'], ['bruma', 'Bruma'], ['niebla', 'Niebla', 'no se ve la pista'], ['lluvia', 'Lluvia', 'pista mojada'], ['nieve', 'Nieve', 'pista resbalosa']] }, { k: 'clima', n: 'Viento', ops: [['calmo', 'Calmo'], ['brisa', 'Brisa', '18 km/h'], ['ventoso', 'Fuerte', '40 km/h y rachas']] },
];
// Doce globos escondidos. El que se revienta no vuelve
export const GLOBOS = [[2100, 26], [-3300, 160], [6900, 12], [11800, 520], [16900, 90], [24650, 14], [-13950, 60], [-17800, 240], [-25200, 45], [35200, 1300], [49600, 24], [-45900, 120]];
const casa = (x) => x > -90000 && x < 72000;
export function libre(id, o) {
  const d = FLOTA[id], L = LUGARES[o.lugar] ? o.lugar : DONDE[clase(id)][0], q = o.cuelga || 'nada', planea = clase(id) === 'planea', kt = { a20: 20, a100: 100, a500: 500 }[q];
  return { id: 'libre', modo: 'libre', titulo: d.nombre, avion: id, hora: o.hora, tiempo: o.tiempo, clima: L === 'barco' ? { nombre: 'Mar', viento: 13, turbulencia: 0.3 } : o.clima, salida: LUGARES[L][2](d), nafta: kt ? 0.45 : 1, aviso: planea ? 'Sin motor: buscá el aire que sube contra las sierras' : '', cuelga: q,
    antes: (J) => { ponerBarco(J, L === 'barco'); },
    inicio: (J) => {
      if (planea) ondas(J); const C = J.r.C = new Combate(J, { misiles: q === 'misiles' ? 4 : 0, bengalas: q === 'misiles' ? 6 : 0, zoom: 6 }), tipo = q === 'bombas' ? 'comun' : q === 'comun' ? 'gorda' : kt ? 'atomica' : null; if (tipo) J.r.B = new Panza(J, { tipo, n: q === 'bombas' ? 2 : q === 'comun' ? 10 : 1, kt }); if (J.r.B) C.mas = [J.r.B.boton()];
      C.alCaer = (b, de) => { if (b.bando && de?.yo) { J.bit.x.derribos = (J.bit.x.derribos || 0) + 1; J.bit.guardar(); } }; if (ARMA[id] || J.r.B) C.botones();
      // Blancos para probar lo que llevás: camiones viejos en el salar y una barcaza en el lago
      for (let i = 0; i < 3; i++) J.cosas.poner('blanco', 50200 + i * 900, null, 0); for (let i = 0; i < 6; i++) J.cosas.poner('camion', 53400 + i * 120, null, -3, { vida: 0.8, ancho: 5, alto: 4 }); for (const x of [8600, 12400]) J.cosas.poner('barcaza', x, AGUA, -4, { vida: 2.4, ancho: 16, alto: 5 });
      J.r.g = GLOBOS.flatMap(([x, y], i) => (J.bit.x.globos[i] ? [] : [Object.assign(J.cosas.poner('globo', x, piso(x) + y, 0, { vuela: true }), { i, vida: 0.05, ancho: 5, alto: 5 })])); C.alRomper = (c) => { if (c.tipo === 'globo') pinchar(J, c); };
      J.r.tv = 6; J.r.te = 25;
    },
    sinc: (J) => { J.r.B?.limpiar(); },
    fisica: (J, p) => J.r.C.fisica(p), alSalirDe: (J) => { J.viento.golpe = null; },
    paso: (J, dt) => {
      const a = J.a, C = J.r.C; C.paso(dt); J.r.B?.paso(dt); if (J.barco) J.barco.paso(dt); if (!C.vivos().length && !(ARMA[id] && C.on)) J.camara.zoom += (1 - J.camara.zoom) * Math.min(1, dt);
      for (const g of J.r.g) if (!g.muerto && Math.hypot(g.x - a.x, g.y - a.y) < 9) { J.cosas.sacar(g); pinchar(J, g); }
      if (o.cielo === 'trafico' && (J.r.tv -= dt) < 0) { J.r.tv = 22 + Math.random() * 20; if (C.vivos(0).length < 3 && casa(a.x)) { const s = Math.random() < 0.5 ? 1 : -1, k = ['dc3', 'pa11', 'catalina', 'p51d'][Math.floor(Math.random() * 4)], x = a.x - s * 5200; C.sumar(k, x, piso(x) + 350 + Math.random() * 500, k === 'pa11' ? 38 : k === 'p51d' ? 120 : 75, s, { bando: 0, modo: 'crucero' }); } C.E.filter((e) => !e.bando && !e.fuera && Math.abs(e.a.x - a.x) > 9000).forEach((e) => C.sacar(e)); }
      if (o.cielo === 'enemigos' && !a.enSuelo && a.altura > 150 && !C.vivos().length && (J.r.te -= dt) < 0) { J.r.te = 20; const s = Math.random() < 0.5 ? 1 : -1, r = id === 'meteor' ? 'pulqui' : id === 'pulqui' ? 'meteor' : ['bf109', 'fw190'].includes(id) ? 'spitfire' : Math.random() < 0.5 ? 'bf109' : 'fw190'; for (let i = 0; i < 1 + (C.derribos > 2 ? 1 : 0); i++) C.sumar(r, a.x - s * (3400 + i * 300), Math.max(piso(a.x) + 700, a.y + 300), 130, s, { piloto: Math.min(0.95, 0.35 + C.derribos * 0.12) }); J.decir(s > 0 ? 'Enemigo por la izquierda' : 'Enemigo por la derecha', 3); }
      J.mira = J.r.B?.n > 0 ? () => { const b = J.r.B.mira(), m = C.mira(); return b && m ? { ...m, otra: b } : b || m; } : null;
    } };
}
function pinchar(J, g) { if (J.bit.x.globos[g.i]) return; J.bit.x.globos[g.i] = Date.now(); J.bit.x.pesos += 50; const n = Object.keys(J.bit.x.globos).length; J.son.campanita(); for (let i = 0; i < 10; i++) J.esc.part.echar('polvo', g.x, g.y, 0, Math.random() * 14 - 7, Math.random() * 10 - 3, Math.random() * 8 - 4, 1.4); J.decir(n >= GLOBOS.length ? 'El último globo. Los encontraste todos' : `Globo escondido: van ${n} de ${GLOBOS.length}`, 3.5); if (n >= GLOBOS.length) J.bit.medalla('globos'); J.bit.guardar(); }
