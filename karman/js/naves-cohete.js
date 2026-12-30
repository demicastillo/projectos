// Los cohetes del juego, con sus números. Alfa y Beta Centauro: los primeros argentinos, de 1961.
import { atmosfera } from './fisica/atmosfera.js';
import { MOTORES, G0, RT, MU } from './fisica/cohete.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), rad = Math.PI / 180;
// 2,705 m de largo, 101 mm, 28 kg en total. Empuje y duración estimados para la altura publicada, unos 20 km
export const ALFA = ({ lastre = 0, inclina = 0 } = {}) => ({ id: 'alfa', etapas: [{ solido: { F: 8250, T: 3.0, I: 210 }, seco: 11.2, comb: 12, d: 0.101, l: 2.2 }], carga: 4.8 + lastre, dCarga: 0.101, punta: 0.505, sinGuia: true, riel: 4, sPara: 1.6, inclina: inclina * rad, cd: 0.95, centro: 0 });
export const BETA = ({ lastre = 0, inclina = 0 } = {}) => ({ id: 'beta', etapas: [{ solido: { F: 8250, T: 3.0, I: 210 }, seco: 9, comb: 12, d: 0.101, l: 1.9 }, { solido: { F: 8250, T: 3.0, I: 210 }, seco: 11.2, comb: 12, d: 0.101, l: 2.2 }], carga: 4.8 + lastre, dCarga: 0.101, punta: 0.505, sinGuia: true, riel: 5, sPara: 1.6, inclina: inclina * rad, cd: 0.95, centro: 0 });
// Etapa armada a partir del motor, la cantidad y las toneladas de combustible. El tanque pesa un 6 % de lo que lleva
export const etapa = (motor, n, ton, d, mas = 0) => { const m = MOTORES[motor], comb = ton * 1000; return { motor, n, comb, seco: Math.round(n * m.kg * 1.12 + comb * (m.dens < 500 ? 0.11 : 0.045) + 250 + mas), d, l: +(comb / m.dens / (Math.PI * d * d / 4) * 1.08 + m.l + 0.6).toFixed(1) }; };
export const LANZADOR = (o = {}) => ({ id: 'lanzador', etapas: [etapa(o.m1 || 'merlin', o.n1 || 9, o.t1 || 300, o.d || 3.7), etapa(o.m2 || 'merlinv', o.n2 || 1, o.t2 || 80, o.d2 || o.d || 3.7)], carga: o.carga ?? 6000, dCarga: o.d || 3.7, punta: 9, centro: 0, rcs: true, aguanta: 9500 });
export const CAPSULA = () => ({ id: 'capsula', etapas: [], carga: 2900, dCarga: 2.6, punta: 2.4, capsula: true, rcs: true, sPara: 580, cdBase: 1.5, cd: 2.4, cdLado: 0.6, centro: 0, gRompe: 30, giroMax: 0.5 });
// La primera etapa que vuelve: 26 t vacía, tres prendidos para frenar, uno para posarse
export const RETORNO = ({ comb = 34 } = {}) => ({ id: 'retorno', etapas: [{ motor: 'merlin', n: 9, comb: comb * 1000, seco: 25600, d: 3.7, l: 42, enciende: 6 }], carga: 0, dCarga: 3.7, punta: 0, vuelve: true, rcs: true, cdBase: 1.1, centro: 2.4, giroMax: 0.34 });
// La que no lleva patas: acero, setenta metros, y una torre que la ataja. Con tres motores al mínimo sí puede quedarse quieta
export const ATAJADA = ({ comb = 130 } = {}) => ({ id: 'atajada', etapas: [{ motor: 'raptor', n: 13, comb: comb * 1000, seco: 200e3, d: 9, l: 66, enciende: 6, minimo: 0.24, acero: true }], carga: 0, dCarga: 9, punta: 0, vuelve: true, agarra: 30, rcs: true, cdBase: 1.1, centro: 0, giroMax: 0.26 });
// Piloto automático de subida: vertical, se acuesta de a poco y corta al llegar. Es la misma guía que se dibuja en asistido
export const AJ = { h: 140e3, e: 0.5, k: 1.8, s: 10 };
export function guiaSubida(c, meta = 200e3) { const h = c.h, rt = lim((h - 700) / AJ.h, 0, 1); let g = 90 * rad * rt ** AJ.e * 0.98; if (c.etapas.length === 1 || h > 95e3) { const falta = meta - h, tg = Math.max(20, (7780 - c.vh) / 14), vq = lim(falta / tg * AJ.k, -120, 900), ac = Math.max(2, c.empuje / c.masa), gr = 9.4 - c.vh * c.vh / c.r, s = lim((gr + (vq - c.vv) / AJ.s) / ac, -0.35, 0.92); g = Math.PI / 2 - Math.asin(s); } if (c.q > 6000) g = c.incl + lim(g - c.incl, -0.06, 0.06); return g; }
export function piloto(c, meta = 200e3) { const g = guiaSubida(c, meta); c.mando = lim((g - c.giro) * 1.6 - c.w * 1.2 + c.vh / c.r * 4, -1, 1); c.gases = c.q > 32e3 ? 0.75 : 1; if (c.etapa.m) c.gases = lim(Math.min(c.gases, 4 * G0 * c.masa / ((c.etapa.n || 1) * c.etapa.m.Fv)), 0.05, 1); if (c.etapas.length > 1 && c.etapa.quedan <= 0) { c.soltar(); c.tSep = c.t; } if (!c.fuego && c.etapa.quedan > 0 && c.t - (c.tSep ?? -9) > 2.5) c.encender(); }

export const vuelta1 = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const RETRO = { solido: { F: 17500, T: 22, I: 270 }, seco: 330, comb: 146, d: 2.2, l: 1.5, retro: true };
// Cuánta palanca hace falta para llegar al piso a 2 m/s con los motores que están elegidos
export function palancaBajada(c) { if (c.op.agarra) { const m = c.masa, F1 = c.etapa.m.Fm * 0.99, hh = Math.max(0, c.h - c.piso), v = -c.vv, vq = Math.min(2 + hh * 0.13, Math.sqrt(120 + 2 * 11 * hh)); return { pide: lim((G0 + (v - vq) * 0.7 + (hh > 90 ? 11 * lim(v / vq, 0, 1) : 0) - Math.min(9, c.q * c.diametro ** 2 * 0.785 * 1.6 / m)) * m / (F1 * (c.unos || 3)), 0.05, 1.3), a1: ((v * v - 100) / (2 * Math.max(1, hh)) + G0) * m / F1 }; } const m = c.masa, F1 = c.etapa.m.Fm * 0.99, hh = Math.max(0.5, c.h - c.piso - c.baseA), v = Math.max(0, -c.vv), a = (v * v - 4) / (2 * hh) + G0 - Math.min(9, c.q * c.diametro ** 2 * 0.785 * 1.6 / m); return { pide: lim(a * m / (F1 * (c.unos || 9)), 0, 1.3), a1: a * m / F1 }; }
// Dónde tocaría el suelo si se deja caer, con el aire frenando. antes: cambio de velocidad en m/s en contra de la marcha
const aire = { rho: 0, p: 0, a: 0 };
export function caeEn(c, antes = 0) {
  let { px, py, vx, vy } = c; const v0 = Math.hypot(vx, vy); if (antes) { const k = 1 - antes / v0; vx *= k; vy *= k; } const cap = c.op.capsula || c.op.conCapsula, m = cap ? 2900 : c.masa, S = cap ? Math.PI * 1.69 * 1.5 : c.op.vuelve ? 11 : 0.02; let t = 0, ang = Math.atan2(px, py);
  for (let i = 0; i < 4000; i++) {
    const hh = Math.hypot(px, py) - RT; if (hh < 0) return { ang, t }; const v = Math.hypot(vx, vy), dt = hh > 160e3 ? 4 : hh > 100e3 ? 1 : v > 400 ? 0.4 : 1.5; let rho = 0; if (hh < 160e3) { atmosfera(Math.min(86000, hh), aire); rho = aire.rho * (hh > 86000 ? Math.exp(-(hh - 86000) / 6500) : 1); }
    px += vx * dt / 2; py += vy * dt / 2; const r = Math.hypot(px, py), g = MU / (r * r * r), k = Math.min(0.9 / dt, 0.5 * rho * S * v / m); vx -= (px * g + vx * k) * dt; vy -= (py * g + vy * k) * dt; px += vx * dt / 2; py += vy * dt / 2; t += dt; ang += vuelta1(Math.atan2(px, py) - ang); if (ang > 12) return null;
  }
  return null;
}
// Inclinación que conviene al bajar parado: apagado empuja el aire (al revés), prendido empuja el motor
export function guiaBajada(c, objetivo) {
  if (c.op.agarra && c.fuego && c.h - c.piso < 900) return lim((lim((objetivo - c.x) * 0.16, -9, 9) - c.vh) * 0.45 / Math.max(6, c.empuje / c.masa), -0.13, 0.13); // con los brazos cerca, despacio y casi derecho
  const dx = c.x - objetivo, t = Math.max(1.5, c.h / Math.max(12, -c.vv)), quiere = c.h - c.piso < (c.op.agarra ? 6 : 40) ? 0 : lim(-dx / Math.max(3, t * 0.62), -120, 120), S = c.diametro ** 2 * 0.785, F = c.fuego ? c.empuje / c.masa : 0;
  const neto = F - (c.q * S * 3.2 + c.q * 0.75 * c.diametro * c.largo * Math.min(0.3, Math.abs(c.giro))) / c.masa; if (Math.abs(neto) < 2.5) return 0; // el aire empuja al revés que el motor: cuando se empatan, derecho
  const tope = c.h - c.piso < 120 ? 0.07 : 0.26, pide = lim((quiere - c.vh) * (F ? 0.8 : 0.5), -20, 20); return lim(pide / neto, -tope, tope);
}
