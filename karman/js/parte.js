// El tiempo no se muestra: se escucha. Acá se inventa el día y se escribe el parte que lo cuenta.
export const azar = (s) => { let n = (s * 2654435761) >>> 0 || 1; return () => { n ^= n << 13; n >>>= 0; n ^= n >>> 17; n ^= n << 5; n >>>= 0; return n / 4294967296; }; };
export const elegir = (r, L) => L[Math.floor(r() * L.length)];
const NUM = { 5: 'cinco', 10: 'diez', 15: 'quince', 20: 'veinte', 25: 'veinticinco', 30: 'treinta' };
const PIES = { 2: 'dos mil', 3: 'tres mil', 4: 'cuatro mil', 6: 'seis mil', 9: 'nueve mil', 12: 'doce mil' };
export const PIE = 0.3048;

export function tiempoDe(r, op = {}) {
  const este = op.este ?? r() < 0.3, nudos = op.nudos ?? elegir(r, [5, 10, 15, 20, 25]), rachas = op.rachas ?? (nudos > 15 && r() < 0.7), techo = op.techo ?? elegir(r, [3, 4, 6, 9, 12]), cielo = op.cielo ?? (techo >= 9 ? 'despejado' : elegir(r, ['nublado', 'nublado', 'lluvia', 'nieve'])), hielo = op.hielo ?? (cielo !== 'despejado' && r() < 0.6 || r() < 0.2 ? Math.min(techo, elegir(r, [3, 4, 6])) : 0), carb = op.carb ?? (hielo && r() < 0.5);
  return { este, nudos, rachas, techo, cielo, hielo, carb, clima: { nombre: 'propio', viento: nudos * 0.5144 * (este ? -1 : 1) * 0.72, turbulencia: rachas ? 2.6 : 0.4 + nudos * 0.05 }, fnHielo: hielo ? (x, y) => (y > hielo * 1000 * PIE ? Math.min(1, 0.45 + (y - hielo * 1000 * PIE) / 900) : 0) : null };
}
// Las mismas frases cortas que están grabadas, en el orden de siempre
export function lineasParte(t, hora = 'siete', cola = 'Abríguese el que salga.') {
  const L = [`Paso del Viento, ${hora} horas.`, `Viento del ${t.este ? 'este' : 'oeste'}, ${NUM[t.nudos]} nudos${t.rachas ? ', rachas' : ''}.`, t.cielo === 'despejado' ? `Techo, ${PIES[t.techo]} pies.` : `Techo, ${PIES[t.techo]} pies.`];
  if (t.cielo === 'lluvia') L.push('Lluvia en el valle.'); if (t.cielo === 'nieve') L.push('Nieva.'); if (t.hielo) L.push(t.carb ? `Hielo en el carburador de ${PIES[t.hielo]} para arriba.` : `Hielo en altura, de ${PIES[t.hielo]} para arriba.`); if (cola) L.push(cola); return L;
}
export const DESPEDIDAS = ['Abríguese el que salga.', 'Por el valle se pasa.', 'Eso es todo.'];
