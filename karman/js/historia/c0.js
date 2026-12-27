// Antes de todo.
import { h, boton, fuentes } from './comun.js';
const toque = (H) => ({ saltar: false, salir: false, async abrir(cont, D) { await fuentes(); cont.append(h('div', { class: 'negro' }, h('p', {}, '14 de julio de 1951'))); D.botones(boton('Tocá para empezar', () => { H.k.son.arrancar(); D.fin(1); }, true)); cont.querySelector('.negro').addEventListener('click', () => { H.k.son.arrancar(); D.fin(1); }); }, sonido() {} });
const cielo = {
  id: 'p0', avion: 'tero1', hora: 'manana', tiempo: 'despejado', clima: 'brisa', nafta: 1, consumo: 0.72, asistido: true, inmune: true, oido: true, sinLibreta: true, sinConsejo: true, sinAlertas: true, rasante: true, salida: { x: 60, y: null }, aviso: '', sinBotones: ['tren', 'flaps', 'tonel', 'vuelta', 'freno'],
  sinc: (J) => { J.son.oido = false; J.a.motorTrabado = J.e.p >= 2; }, inicio: (J) => { J.r.n = 0; },
  mandos: (J, m) => { const a = J.a, q = !J.ctl.tocaPalanca; if (a.enSuelo) { if (q && a.ias > 75) m.cabeceo = 0.55; return; } if (a.alturaRuedas > 60 && a.mando.tren) a.mando.tren = 0; a.sangre = Math.max(a.sangre ?? 1, 0.6); if (q && a.y < 14000) { const e = (J.e.p < 2 ? 1.12 : 1.25) - a.gama; m.cabeceo = Math.abs(e) < 0.02 ? 0 : Math.max(-0.12, Math.min(0.34, e * 0.9)); } },
  // Sin manos, el avión busca el cielo solo: nadie se queda mirando el horizonte
  fisica: (J, p) => { const a = J.a, f = a.fuerzaExtra ||= [0, 0]; f[0] = f[1] = 0; if (a.enSuelo || a.alturaRuedas < 25 || a.estrellado) return; const alto = Math.max(0, Math.min(1, (a.y - 9000) / 6000)); if (!alto || J.ctl.tocaPalanca && a.y < 14000) return; a.gamaRetenida = null; const q = (Math.max(-0.1, Math.min(0.13, (1.25 - a.gama) * 0.7)) + 9.8 * Math.cos(a.gama) / Math.max(60, a.va)) * alto, F = q * a.masa * a.va; f[0] = -F * Math.sin(a.gama); f[1] = F * Math.cos(a.gama); },
  // El mando pega en el tope. Cada vez más seco
  trabado: (J, ctl) => { const r = J.r; if (ctl.gases < 0.03 && ctl.usoG > (r.u || 0) + 260) { r.u = performance.now(); r.n++; J.son.golpe(Math.min(0.8, 0.32 + r.n * 0.08), 90 + Math.min(12, r.n) * 22); J.son.rafaga(0.04, 'bandpass', 2600 + Math.min(12, r.n) * 200, 1700, 0.22, 0, 0, 3); navigator.vibrate?.(20 + r.n * 6); J.esc.camara.sacudon += 0.4; if (r.n < 9) ctl.poner(0.16); } },
  paso: (J, dt) => { const a = J.a, e = J.e; J.son.a?.(J.son.viento.g.gain, 0.2 * Math.exp(-a.y / 7000), 0.3); if (a.y > 9000) { e.air = (e.air ?? 0) - dt; if (e.air <= 0) { e.air = 4.4; J.son.respiro(Math.min(1.6, (a.y - 7000) / 9000)); } } },
  pasos: [
    { voz: ['meca', 'Tero, base. Cuando quieras.'], texto: (J) => (J.gases < 0.6 ? 'Pulgar izquierdo arriba' : J.a.enSuelo && J.a.ias > 62 ? J.tirar.tirar : ''), listo: (J) => !J.a.enSuelo && J.a.alturaRuedas > 30 },
    { voz: ['elena', '¡Aníbal, esto patea! Patea como la yegua de tu hermana.', { aire: true }], texto: (J) => (J.a.gama < 0.8 ? 'Nariz al cielo' : ''), listo: (J) => J.a.y > 11800 },
    { voz: ['meca', 'Tero, cortá motor.'], entrar: (J) => { J.a.motorTrabado = true; J.r.u = performance.now(); }, texto: (J) => (J.r.n < 1 ? 'Pulgar izquierdo abajo: cortá el motor' : ''), listo: (J) => J.r.n > 0 && J.e.tp > 4.5 || J.e.tp > 14 },
    { voz: ['meca', 'Tero, cortá.'], listo: (J) => J.e.tp > 5 },
    { voz: ['meca', 'Elena. Cortá.'], listo: (J) => J.e.tp > 5.5 },
    { voz: ['elena', 'Voy a tardar.', { aire: true }], cada: (J) => { if (J.e.tp > 2.6 && !J.r.rota) { J.r.rota = 1; J.son.rafaga(2.6, 'bandpass', 2400, 700, 0.35, 0, 0, 1); J.son.rafaga(0.2, 'highpass', 4000, 2000, 0.25, 2.5); } }, listo: (J) => J.e.tp > 11 },
  ],
};
export const C0 = { titulo: '', escenas: [{ id: 'p0', corre: async (H) => {
  const k = H.k; if (!k.son.listo) await H.escena(toque(H)); const m = { ...cielo, pasos: cielo.pasos.map((p, i, L) => (i === L.length - 1 ? { ...p, salir: () => { k.telon.classList.add('seco', 'puesto'); k.voces.callar(); k.son.silenciar(true); } } : p)) };
  try { await H.vuelo(m, { directo: true, demora: 3200 }); } finally { k.telon.classList.remove('seco'); k.son.silenciar(false); }
} }] };
