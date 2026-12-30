// Consejos para llegar a la pista y la nota de cada aterrizaje.
import { PISTAS } from './mundo/relieve.js';
const km = (v) => Math.round(v * 3.6), lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const sobrePista = (x) => PISTAS.find((p) => x > p.x0 - 60 && x < p.x1 + 60) || null;
// Pendiente de la línea celeste: 3 grados con motor. Sin motor, lo que el avión planea con ruedas y flaps
export const pendiente = (a) => (a.d.tipoMotor === 'ninguno' ? 0.055 : a.d.tipoMotor === 'cohete' ? 0.12 : a.combustible > 0 && !a.apagado && !a.roto?.motor ? 0.0524 : 0.12);
const lejosDe = (p, x) => (x < p.x0 ? p.x0 - x : x > p.x1 ? x - p.x1 : 0);
// La pista a la que tiene sentido ir según hacia dónde volás
export function objetivo(a) { const s = Math.sign(a.vx) || 1; let m = null, d = 1e12; for (const p of PISTAS) { const c = (p.x0 + p.x1) / 2, l = lejosDe(p, a.x) + ((c - a.x) * s < 0 && lejosDe(p, a.x) > 0 ? 15000 : 0); if (l < d) { d = l; m = p; } } return m; }
// Compara con la senda de 3 grados y dice una sola cosa por vez
export function consejoFinal(a, p) {
  const s = Math.sign(a.vx) || 1, largo = p.x1 - p.x0, mete = Math.min(300, largo * 0.2), toque = s > 0 ? p.x0 + mete : p.x1 - mete, d = (toque - a.x) * s, Va = a.d.velocidades.aproximacion, sin = !a.kW && a.d.tipoMotor === 'ninguno', alas = a.d.flaps[2] > 0, h = a.y - (p.h || 0) - (a.d.altoRuedas || 1.6), v = a.ias, ideal = d * pendiente(a);
  if (d < -largo * 0.5) return h > 3 ? 'Te pasaste: motor a fondo y probá de nuevo' : 'Dejalo apoyar'; if (p.barco) { if (d < 900) return v > Va * 1.12 ? 'Rápido: aflojá un poco el motor' : v < Va * 0.9 ? 'Lento: dale motor' : h > ideal * 1.4 + 8 ? 'Alto: apuntá más abajo' : h < ideal * 0.6 + 1 ? 'Bajo: dale motor' : 'Bien. Clavalo en la cubierta, sin frenar la caída'; }
  else if (h < 12 && d < 900) return h > 5 ? 'Motor al mínimo' : 'Apuntá apenas hacia arriba y dejalo apoyar';
  if (v < Va * 0.87) return sin ? 'Muy lento: apuntá más abajo' : 'Muy lento: dale motor'; const gas = a.mando.acelerador > 0.08; if (h > ideal * 1.5 + 40) return gas ? 'Estás alto: motor al mínimo' : v > Va * 1.33 ? 'Alto y rápido: nivelá para frenar' : 'Estás alto: apuntá un poco más abajo'; if (h < ideal * 0.6 - 8) return sin ? 'Estás bajo: nivelá' : 'Estás bajo: motor y nivelá';
  if (v > Va * 1.22) return gas ? 'Vas rápido: bajá el motor' : alas && a.mando.flaps < 2 && v < Math.min(Va * 1.52, a.d.vFlaps[1]) ? `Vas rápido: flaps en ${a.d.flaps[2]}` : 'Vas rápido: nivelá un momento'; return `Venís bien: seguí la línea celeste a ${Math.round(km(Va) / 5) * 5} km/h`;
}
// Después de un golpe: qué probar distinto
export const CONSEJOS = { agua: 'Mirá la altura antes de apuntar hacia abajo', capotaje: 'Esperá a que baje la cola y recién ahí frená', ala: 'Para darte vuelta hace falta más altura', nariz: 'Levantá antes, con un poco de motor', helice: 'Frená con la cola apoyada', alaRota: 'Más suave: a esta velocidad el ala no aguanta', otro: 'Llegá bajando a menos de 3 metros por segundo' };

// Nota: cuánto golpeó, dónde tocó, a qué velocidad y si rebotó
export function nota(ap, a) {
  const p = sobrePista(a.x), vs = Math.abs(ap.vs), s = ap.sentido, zona = p ? (s > 0 ? ap.x - p.x0 : p.x1 - ap.x) : -1, largo = Math.abs(a.x - ap.x); let n = 100;
  n -= lim((vs - 0.7) * 16, 0, 45); n -= ap.rebotes * 9; if (!p) n -= 35; else n -= zona < 0 ? 20 : lim((zona - 520) / 28, 0, 20) + lim((120 - zona) / 12, 0, 8); n -= lim((ap.v / a.d.velocidades.umbral - 1.22) * 60, 0, 15); if (a.roto.helice) n -= 25; if (a.roto.tren) n -= 35; n = Math.round(lim(n, 5, 100));
  const titulo = a.roto.tren ? 'Aterrizaje de panza' : a.roto.helice ? 'Entero, menos la hélice' : n >= 93 ? 'Ni se sintió' : n >= 80 ? 'Muy buen aterrizaje' : n >= 62 ? 'Buen aterrizaje' : n >= 40 ? 'Bajó, que no es poco' : vs > 2.4 ? 'Tocaste muy fuerte' : 'Entero, y con eso alcanza';
  const texto = a.roto.tren ? 'El avión va al taller, pero vos caminás.' : vs > 2.4 ? 'Probá llegar con un poco más de motor y apuntar apenas hacia arriba a unos 5 metros del piso.' : ap.rebotes ? 'Rebotó: suele pasar por llegar rápido. Esperá a que pierda velocidad antes de apoyar.' : !p ? 'Aterrizaste en el campo. Con pista es más fácil.' : zona > 700 ? 'Tocaste muy adentro de la pista. Empezá a bajar un poco antes.' : zona < 0 ? 'Tocaste antes de la pista. Un poco más de motor al final.' : `Apoyaste a ${Math.round(zona / 10) * 10} metros del comienzo de la pista. ${zona < 450 ? 'Justo donde va.' : 'Había lugar de sobra.'}`;
  return { n, titulo, texto, datos: [['Nota', `${n} de 100`], ['Bajabas a', `${vs.toFixed(1).replace('.', ',')} m/s`], ['Tocaste a', `${km(ap.v)} km/h`], ['Rodaste', `${Math.round(largo)} m`], ...(ap.rebotes ? [['Rebotes', String(ap.rebotes)]] : [])] };
}
