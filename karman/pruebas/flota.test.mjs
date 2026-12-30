// Cada avión volando contra sus números publicados: pérdida, velocidad máxima, subida, despegue y aterrizaje solo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Avion } from '../js/fisica/avion.js';
import { FLOTA, REALES } from '../js/fisica/flota.js';
import { entorno, correr } from './util.mjs';
const VER = process.env.VER, cerca = (v, ref, tol, q) => { console.log(`   ${q}: ${v.toFixed(1)} (real ${ref})`); if (!VER) assert.ok(Math.abs(v - ref) <= ref * tol, `${q}: ${v.toFixed(1)} contra ${ref}`); };
const nuevo = (id, op) => { const a = new Avion(FLOTA[id], entorno()); a.factorConsumo = 0; a.reiniciar({ carga: REALES[id]?.carga || 0, ...op }); return a; };
const pares = [...new Set(Object.keys(REALES))].filter((k) => !VER || VER === '1' || VER.split(',').includes(k));
for (const id of pares) test(id, () => {
  const R = REALES[id], d = FLOTA[id], K = 3.6;
  const perd = (fl, tren) => { const a = nuevo(id, { y: 900, v: d.velocidades.aproximacion * 1.15, flaps: d.flaps[fl], tren }); let v = 999; correr(a, 45, () => { a.gamaRetenida = 0; if (a.nzAero > 0.985) v = Math.min(v, a.ias); }); return v * K; };
  cerca(perd(0, d.trenFijo ? 1 : 0), R.perdida[0], 0.07, 'pérdida limpio'); if (d.flaps[2] && R.max) cerca(perd(2, 1), R.perdida[1], 0.07, 'pérdida con flaps');
  const max = (y) => { const a = nuevo(id, { y, v: (y ? R.max[0] : R.maxMar) / K * 0.93, tren: 0, acelerador: 1, combustible: 0.6 }); a.mando.acelerador = 1; correr(a, 150, () => { a.gamaRetenida = 0; a.y = y || 60; a.mando.tren = 0; }); return a.va * K; };
  if (R.max) { cerca(max(0), R.maxMar, 0.06, 'máxima abajo'); if (R.max[1]) cerca(max(R.max[1]), R.max[0], 0.06, 'máxima arriba'); }
  // Sostiene una velocidad con la nariz y mide cuánto sube o baja cuando ya se estabilizó
  const reg = (v0, acel) => { const a = nuevo(id, { y: 500, v: v0, tren: d.trenFijo ? 1 : 0, acelerador: acel, combustible: 0.7 }); a.mando.acelerador = acel; let s = 0, n = 0, m = 0; correr(a, 60, (q, t) => { if (t > 1) m += (q.va - v0) * 0.00004; q.gamaRetenida = Math.max(-0.3, Math.min(0.9, (q.va - v0) * 0.03 + m + (acel ? 0.1 : -0.03))); if (t > 40) { s += q.vy; n++; } q.y = 500; }); return s / n; };
  if (R.sube) cerca(Math.max(...[0.85, 1, 1.2].map((k) => reg(d.velocidades.mejorSubida * k, (R.regimen || 1) ** (1 / 1.15)))), R.sube, 0.25, 'subida m/s');
  if (R.planeo) { let mejor = 0, hu = 9; for (const v of [17, 20, 23, 26, 30]) { const s = -reg(v, 0); mejor = Math.max(mejor, v / s); } hu = -reg(70 / 3.6, 0); cerca(mejor, R.planeo, 0.12, 'planeo'); cerca(hu, R.hunde, 0.15, 'hundimiento a 70 km/h'); }
});
for (const id of Object.keys(FLOTA)) if (!['planeador', 'tero', 'pa11f'].includes(id)) test(`${id}: despega solo y queda parejo en el aire`, () => {
  const a = new Avion(FLOTA[id], entorno()); a.factorConsumo = 0; a.reiniciar({ combustible: 0.6, carga: REALES[id]?.carga || 0 }); if (FLOTA[id].esquies) a.e.superficie = () => ({ friccion: 0.35, rodadura: 0.05, rugosidad: 0, tipo: 'nieve' }); correr(a, 3); assert.ok(Math.abs(a.vx) < 0.1 && Math.abs(a.omega) < 0.02, 'quieto en el piso'); a.mando.flaps = 1; a.mando.acelerador = 1; a.mando.freno = 0; let x = null; correr(a, 60, () => { a.mando.cabeceo = a.enSuelo ? (a.ias > a.d.velocidades.rotacion ? 0.55 : 0) : 0; if (!a.enSuelo && x === null && a.alturaRuedas > 0.5) x = a.x; if (a.altura > 60) { a.mando.tren = 0; } return a.altura < 300; });
  console.log(`   despegó en ${x?.toFixed(0)} m`); assert.ok(!a.estrellado && x > 0, 'en el aire'); if (!VER) assert.ok(x < 1500);
  const b = new Avion(FLOTA[id], entorno()); b.reiniciar({ x: -4000, y: 214, v: b.d.velocidades.aproximacion, gama: -0.052, tren: 1, flaps: b.d.flaps[2], acelerador: 0.3, combustible: 0.4 }); b.mando.flaps = 2; if (FLOTA[id].esquies) b.e.superficie = a.e.superficie; let toque = null; correr(b, 220, () => { const h = b.alturaRuedas, meta = b.x < 250 ? -Math.atan2(h - 0, Math.max(200, 300 - b.x)) : -0.03; if (!b.enSuelo) { const e = b.d.velocidades.aproximacion - b.ias; b.mando.acelerador = h < 3 ? 0 : Math.max(0, Math.min(1, 0.3 + e * 0.12 - (b.ax || 0) * 0.3 * b.sentido)); if (h > 14) b.gamaRetenida = meta; b.mando.cabeceo = 0; } else { b.mando.acelerador = 0; b.mando.cabeceo = 0; b.mando.freno = 1; } for (const e of b.eventos) if (e.tipo === 'toque') toque ??= e; b.eventos.length = 0; return !b.estrellado && !(b.enSuelo && Math.abs(b.vx) < 0.5 && toque); });
  console.log(`   aterrizó: ${toque ? `${(-toque.vs).toFixed(1)} m/s a ${(toque.v * 3.6).toFixed(0)} km/h, paró a ${(b.x - toque.x).toFixed(0)} m` : 'no'} ${b.causa || ''}`); assert.ok(!b.estrellado && toque, `aterrizaje: ${b.causa}`);
});
