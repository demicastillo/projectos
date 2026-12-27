import { Avion, PASO } from '../js/fisica/avion.js';
import { P51D } from '../js/fisica/p51d.js';
import { Viento, CLIMAS } from '../js/fisica/viento.js';

export const MPH = 0.44704, PIE = 0.3048;
export const pista = { friccion: 1, rodadura: 0.018, rugosidad: 0 };
export function entorno(clima = CLIMAS.calmo) {
  return { suelo: () => 0, superficie: () => pista, viento: new Viento(clima) };
}
export function nuevo(op = {}, asistido = true, clima) {
  const a = new Avion(P51D, entorno(clima));
  a.asistido = asistido;
  a.reiniciar(op);
  a.factorConsumo = 0;
  return a;
}
export function correr(a, seg, cada) {
  const n = Math.round(seg / PASO);
  for (let i = 0; i < n; i++) { if (cada && cada(a, i * PASO) === false) return i * PASO; a.paso(PASO); }
  return seg;
}
