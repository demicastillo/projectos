// La física contra números publicados del P-51D. Entre paréntesis, de dónde sale cada referencia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosfera } from '../js/fisica/atmosfera.js';
import { CLIMAS } from '../js/fisica/viento.js';
import { nuevo, correr, MPH, PIE } from './util.mjs';

const entre = (v, a, b, que) => { console.log(`   ${que}: ${v.toFixed(2)}  (aceptado ${a} a ${b})`); assert.ok(v >= a && v <= b, `${que}: ${v} fuera de ${a}..${b}`); };
const cerca = (v, ref, tol, que) => entre(v, +(ref * (1 - tol)).toFixed(4), +(ref * (1 + tol)).toFixed(4), que);

test('atmósfera estándar', () => {
  cerca(atmosfera(0).rho, 1.225, 0.001, 'densidad al nivel del mar');
  cerca(atmosfera(11000).p, 22632, 0.01, 'presión a 11 km');
  cerca(atmosfera(20000).rho, 0.0889, 0.01, 'densidad a 20 km');
  cerca(atmosfera(50000).p, 79.8, 0.02, 'presión a 50 km');
  cerca(atmosfera(0).a, 340.3, 0.001, 'velocidad del sonido');
});

test('parado sobre las ruedas: queda quieto y apoya bien', () => {
  const a = nuevo(); correr(a, 6);
  entre(a.theta * 57.3, 11, 15, 'ángulo en tierra (°)');
  entre(Math.abs(a.vx), 0, 0.02, 'deslizamiento (m/s)');
  entre(a.nz, 0.95, 1.05, 'carga (g)');
});

const perdida = (flaps, tren) => {
  const a = nuevo({ y: 1000, v: 62, flaps, tren, acelerador: 0 }); let v = 99;
  correr(a, 40, () => { a.gamaRetenida = 0; if (a.nzAero > 0.985) v = Math.min(v, a.ias); });
  return v / MPH;
};
test('velocidad de pérdida, 9.000 lb', () => {
  cerca(perdida(0, 0), 101.5, 0.04, 'limpio, mph (101-102 publicado)');
  cerca(perdida(50, 1), 94, 0.04, 'tren y flaps, mph (94 en la ficha de AOPA/USAF)');
});

test('despegue con 20° de flaps', () => {
  const a = nuevo(); correr(a, 1); a.mando.flaps = 1; correr(a, 5);
  a.mando.acelerador = 1; correr(a, 2.5); a.mando.freno = 0;
  const x0 = a.x; let rod = null, v = 0;
  correr(a, 40, () => {
    if (a.ias > 46) a.mando.cabeceo = 0.4;
    if (rod === null && !a.enSuelo && a.tiempoEnAire > 0.3) { rod = (a.x - x0) / PIE; v = a.ias / MPH; }
    if (a.alturaRuedas > 15.2) return false;
  });
  entre(rod, 900, 1500, 'carrera, pies'); entre(v, 98, 118, 'velocidad al despegar, mph');
  assert.ok(!a.roto.helice);
});

const trepada = (y, v) => {
  const a = nuevo({ y, v, acelerador: 1, tren: 0 }); let g = 0.1, s = 0, n = 0;
  correr(a, 60, (_, t) => { g = Math.max(-0.2, Math.min(0.6, g + (a.va - v) * 0.02 / 240)); a.gamaRetenida = g; a.y = y; if (t > 30) { s += a.vy; n++; } });
  return (s / n / PIE) * 60;
};
test('subida y techo', () => {
  entre(trepada(10, 76), 3200, 3650, 'subida al nivel del mar, pies/min (3.200 a 3.475)');
  entre(trepada(12400, 152), 0, 350, 'a 12.400 m casi no sube, pies/min (techo 12.770 m)');
});

const maxima = (y) => { const a = nuevo({ y, v: 150, acelerador: 1, tren: 0 }); correr(a, 150, () => { a.gamaRetenida = 0; a.y = y; }); return a.va / MPH; };
test('velocidad máxima', () => {
  cerca(maxima(7620), 437, 0.03, 'a 25.000 pies, mph (437)');
  entre(maxima(10), 355, 395, 'al nivel del mar, mph');
});

test('planeo máximo', () => {
  let mejor = 0;
  for (let v = 60; v < 110; v += 5) { const a = nuevo({ y: 1000, v, tren: 0 }); a.potencia = 0; a.vi = 0; const A = a.aerodinamica(0, {}); mejor = Math.max(mejor, A.Fy / A.D); }
  cerca(mejor, 14.6, 0.06, 'sustentación/resistencia (14,6)');
});

test('efecto suelo: menos resistencia pegado a la pista', () => {
  const D = (y) => { const a = nuevo({ y, v: 50, tren: 0 }); return a.aerodinamica(0, {}).D; };
  entre(D(1.8) / D(200), 0.78, 0.93, 'resistencia cerca del suelo / lejos (fórmula de McCormick)');
});

function aterrizar(asistido, clima) {
  const a = nuevo({ y: 120, v: 58, gama: -0.052, flaps: 50, tren: 1, acelerador: 0.25 }, asistido, clima);
  let x0, I = 0;
  correr(a, 120, (_, t) => {
    const h = a.alturaRuedas;
    if (asistido) a.mando.cabeceo = h < 5 && !a.enSuelo ? 0.12 : 0;
    else {
      const hp = h + a.vy * 0.9, gm = Math.max(-0.052, -(0.3 + 0.2 * Math.max(0, hp)) / a.va), e = gm - a.gama;
      I += e / 240; const c = a.enSuelo ? 0.7 : Math.max(-1, Math.min(1, e * 4 + I - a.omega * 3));
      a.mando.cabeceo += (c - a.mando.cabeceo) * 0.05;
    }
    a.mando.acelerador = h < 10 || a.enSuelo ? 0 : Math.max(0, Math.min(1, 0.28 + (56 - a.va) * 0.08));
    if (a.enSuelo && t > 5) { x0 ??= a.x; if (a.ias < 34) a.mando.freno = 0.8; if (a.vx < 0.3) return false; }
  });
  return { a, toque: a.eventos.find((e) => e.tipo === 'toque'), rodaje: (a.x - x0) / PIE };
}
for (const [asistido, clima] of [[true, 'calmo'], [true, 'ventoso'], [false, 'calmo'], [false, 'brisa'], [false, 'ventoso']])
  test(`aterrizaje ${asistido ? 'asistido' : 'realista'}, ${clima}`, () => {
    const { a, toque, rodaje } = aterrizar(asistido, CLIMAS[clima]);
    assert.ok(!a.estrellado && !a.roto.tren && !a.roto.helice && a.vx < 0.4);
    entre(-toque.vs, 0, 2.2, 'hundimiento al tocar, m/s'); entre(rodaje, 450, 1800, 'rodaje, pies');
  });

test('toque fuerte: aguanta 3 m/s, rompe a 5 m/s', () => {
  const caer = (vs) => { const a = nuevo({ y: 3, v: 50, gama: -Math.asin(vs / 50), flaps: 50 }, false); correr(a, 6); return a; };
  assert.equal(caer(3).roto.tren, false); assert.equal(caer(5).roto.tren, true);
});

test('clavar los frenos con la cola en el aire lo hace capotar', () => {
  const a = nuevo({ y: 1.75, v: 45, flaps: 50 }, false);
  correr(a, 8, () => { a.mando.freno = 1; a.mando.cabeceo = -0.2; });
  assert.ok(a.roto.helice);
});

test('cargas G: el tirón aprieta y oscurece la vista', () => {
  const a = nuevo({ y: 3500, v: 200, acelerador: 1, tren: 0 }, false); let g = 0, vis = 1;
  correr(a, 7, () => { a.mando.cabeceo = 1; g = Math.max(g, a.nz); vis = Math.min(vis, a.vision); });
  entre(g, 7, 11.4, 'pico, g'); entre(vis, 0, 0.3, 'visión mínima');
});

test('gastar combustible alivia el avión y corre el centro de gravedad', () => {
  const a = nuevo({ combustible: 1 }), b = nuevo({ combustible: 0.1 });
  a.aerodinamica(0, {}); b.aerodinamica(0, {});
  assert.ok(b.masa < a.masa - 400 && b.cg !== a.cg);
});

test('soltar los mandos en realista: oscila pero no se cae', () => {
  const a = nuevo({ y: 1500, v: 110, acelerador: 0.6, tren: 0 }, false); let m = 0;
  correr(a, 90, () => { m = Math.max(m, Math.abs(a.gama)); });
  entre(m * 57.3, 0, 12, 'ángulo máximo de trayectoria (°)');
});
