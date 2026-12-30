// Que todo lo que muestra el menú se pueda armar con cualquier combinación de opciones, y que lo difícil se pueda ganar.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MODOS, porDefecto } from '../js/modos.js';
import { encargo, CLASES } from '../js/misiones.js';
import { FLOTA } from '../js/fisica/flota.js'; import { Avion } from '../js/fisica/avion.js'; import { suelo, AGUA } from '../js/mundo/relieve.js';
import { Cohete, RT } from '../js/fisica/cohete.js'; import { ATAJADA, RETORNO, guiaBajada, palancaBajada, vuelta1 } from '../js/naves-cohete.js';
import { Modulo, guia } from '../js/luna.js'; import { SueloLunar, LUGARES } from '../js/modelos/lunar.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), piso = (x) => Math.max(suelo(x), AGUA), k = { bit: { x: { records: {}, estrellas: {}, hechos: {}, dia: {}, lin: {} }, guardar() {} } };

const combinar = (dec) => (dec || []).reduce((L, q) => L.flatMap((o) => q.ops.map((p) => ({ ...o, [q.k]: p[0] }))), [{}]);
for (const M of MODOS) test(`${M.n}: cada ficha se arma con todas sus opciones`, () => {
  const F = M.fichas(k); assert.ok(F.length > 0); assert.equal(new Set(F.map((f) => f.id)).size, F.length, 'hay fichas con el mismo nombre interno'); let n = 0;
  for (const f of F) { assert.ok(f.titulo && f.d !== undefined, f.id); let L = combinar(f.dec); if (L.length > 300) L = [porDefecto(f), ...L.filter((_, i) => i % Math.ceil(L.length / 300) === 0)];
    for (const d of L) { const m = f.luna || f.armador || f.id === 'coh-taller' ? f : f.armar(d), donde = `${f.id} ${JSON.stringify(d)}`; n++; assert.ok(m, donde); if (M.cohete) { assert.ok(m === f || m.op, donde); continue; } assert.ok(FLOTA[m.avion], `${donde}: no existe el avión ${m.avion}`); const s = m.salida; if (s?.v > 0) assert.ok(s.y > piso(s.x) + 8, `${donde}: arranca bajo tierra`); if (M.id !== 'libre') assert.ok(m.pasos?.length, `${donde}: no tiene objetivo`); } }
  console.log(`  ${M.n}: ${F.length} fichas, ${n} combinaciones`);
});
test('los trabajos se arman con cualquier semilla', () => { for (const c of CLASES) for (let s = 1; s < 400; s += 7) { const e = encargo(s, c); for (const d of combinar(e.dec)) { const m = e.armar(d); assert.ok(m.pasos.length, `${c} ${s}`); if (m.salida?.v > 0) assert.ok(m.salida.y > piso(m.salida.x) + 8, `${c} ${s}: arranca bajo tierra`); } } });

test('en vuelo asistido ninguno se estrella por soltar la palanca o por apuntar al piso', () => { for (const id of Object.keys(FLOTA)) for (const [g, h] of [[-1.4, 900], [-0.8, 500], [-0.3, 250]]) for (const suelta of [0, 1]) {
  const a = new Avion(FLOTA[id], { suelo: () => 0, superficie: () => ({ friccion: 1, rodadura: 0.018, rugosidad: 0 }) }); a.asistido = true; a.reiniciar({ x: 0, y: h, v: FLOTA[id].velocidades.aproximacion * 1.9, gama: g, combustible: 0.5, tren: 0, flaps: 0, acelerador: 0.5, sentido: 1 });
  for (let i = 0; i < 240 * 12 && !a.estrellado; i++) { a.mando.punta = suelta ? { x: 0, y: 0 } : { x: Math.cos(g), y: Math.sin(g) }; a.paso(1 / 240); } assert.ok(!a.estrellado, `${id} a ${h} m, ${suelta ? 'suelto' : 'empujando'}: ${a.causa}`); } });

function bajar(op, x0, torre) {
  const X = 52000, c = new Cohete({ ...op, x: X, piso: 2 }), q = RT + 44e3, a = x0 / RT; c.reiniciar({ pos: [Math.sin(a) * q, Math.cos(a) * q, 18, -880], apoyado: false }); c.viento = 0; c.unos = 3; c.aletas = 1; c.derivar(); let freno = 0, t = 0;
  while (!c.roto && !c.apoyado && t < 400) { t += 1 / 60; c.piso = 2 + (torre && Math.abs(c.x - X) < 7 ? torre : 0); const G = c.h > 25e3 && !c.fuego ? 0 : guiaBajada(c, X); c.mando = lim(vuelta1(G - c.giro) * 2.2 - c.w * 1.6 + c.vh / c.r * 4, -1, 1); const { pide, a1 } = palancaBajada(c);
    if (!freno) { if (!c.fuego) { c.gases = 0.7; c.encender(); } else if (c.vv > -430) { c.apagar(); freno = 1; } } else { c.gases = lim(pide, 0.05, 1); if (!c.fuego && (a1 > 0.72 * c.unos && (!torre || c.h - c.piso < 3000) || c.h - c.piso < 60)) c.encender(); if (!torre && c.fuego && pide < 0.36 && c.unos === 3) c.unos = 1; if (c.h < 1500) c.patasPide = true; } c.paso(1 / 60); }
  return { c, dx: Math.abs(c.x - X) };
}
test('la primera etapa se posa en el salar siguiendo las marcas', () => { const { c, dx } = bajar(RETORNO({}), -2600, 0); console.log('  llegó a', c.llego?.v.toFixed(1), 'm/s,', dx.toFixed(1), 'm del centro'); assert.ok(!c.roto && c.apoyado); assert.ok(c.llego.v < 6 && dx < 30); });
test('la torre ataja al cohete siguiendo las marcas', () => { const { c, dx } = bajar(ATAJADA({}), 2200, 30); console.log('  llegó a', c.llego?.v.toFixed(1), 'm/s,', dx.toFixed(1), 'm del centro'); assert.ok(!c.roto && c.apoyado); assert.ok(dx < 7); });
test('se aluniza en los tres lugares con el combustible que viene puesto', () => {
  const DESDE = { mar: [-1500, 430, 38, -9, 720], apeninos: [-2450, 760, 46, -10, 600], polo: [-1650, 520, 36, -9, 500] };
  for (const id of Object.keys(LUGARES)) { const [x, y, vx, vy, comb] = DESDE[id], c = new Modulo(new SueloLunar(id), { x, y, vx, vy }, comb); while (!c.posado && !c.roto && c.t < 400) { const g = guia(c); c.gas = g.gas; c.mando = lim((g.a - c.a) * 3 - c.w * 4, -1, 1); c.paso(1 / 60); } console.log('  ', id, c.roto, c.llego?.v.toFixed(1), 'm/s, sobran', Math.round(c.segundos), 's'); assert.ok(c.posado, `${id}: ${c.roto}`); assert.ok(c.segundos > 15 && Math.abs(c.x) < 40); }
});
