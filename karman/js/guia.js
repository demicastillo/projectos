// Instructor del primer vuelo, avisos y nota del aterrizaje.
import { PISTAS } from './mundo/relieve.js';
const km = (v) => Math.round(v * 3.6), lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const sobrePista = (x) => PISTAS.find((p) => x > p.x0 - 60 && x < p.x1 + 60) || null;
const lejosDe = (p, x) => (x < p.x0 ? p.x0 - x : x > p.x1 ? x - p.x1 : 0);

// La pista a la que tiene sentido ir según hacia dónde volás
export function objetivo(a, fija) {
  if (fija) return PISTAS[0]; const s = Math.sign(a.vx) || 1; let m = null, d = 1e12;
  for (const p of PISTAS) { const c = (p.x0 + p.x1) / 2, l = lejosDe(p, a.x) + ((c - a.x) * s < 0 && lejosDe(p, a.x) > 0 ? 15000 : 0); if (l < d) { d = l; m = p; } } return m;
}
// Consejo de aproximación: compara con la senda de 3 grados
export function consejoFinal(a, p, tirar) {
  const s = Math.sign(a.vx) || 1, toque = s > 0 ? p.x0 + 300 : p.x1 - 300, d = (toque - a.x) * s, Va = a.d.velocidades.aproximacion, sin = !a.kW && a.d.tipoMotor === 'ninguno', alas = a.d.flaps[2] > 0, h = a.alturaRuedas, v = a.ias, ideal = d * 0.0524; if (d < -250) return h > 3 ? 'Te pasaste: motor a fondo y probá de nuevo' : 'Dejalo apoyar';
  if (h < 12) return h > 5 ? 'Motor al mínimo' : `${tirar}, apenas, y dejalo apoyar`;
  if (v < Va * 0.87) return sin ? 'Muy lento: bajá la nariz' : 'Muy lento: dale motor'; const gas = a.mando.acelerador > 0.08; if (h > ideal * 1.5 + 40) return gas ? 'Estás alto: motor al mínimo' : v > Va * 1.33 ? 'Alto y rápido: nivelá un poco para frenar' : 'Estás alto: bajá un poco la nariz'; if (h < ideal * 0.6 - 8) return sin ? 'Estás bajo: dejá de bajar' : 'Estás bajo: dale motor y dejá de bajar'; if (v > Va * 1.22) return gas ? 'Vas rápido: bajá el motor' : alas && a.mando.flaps < 2 && v < Math.min(Va * 1.52, a.d.vFlaps[1]) ? `Vas rápido: poné flaps en ${a.d.flaps[2]}` : 'Vas rápido: levantá apenas la nariz'; return `Venís bien: seguí la línea celeste a ${Math.round(km(Va) / 5) * 5} km/h`;
}

export class Guia {
  constructor(textos) { this.e = 0; this.t = 0; this.k = 0; this.miro = false; this.txt = textos; }
  final(a, p) { const texto = consejoFinal(a, p, this.txt.tirar); return { texto, boton: texto.includes('flaps') ? '#b-flaps [data-f="2"]' : null }; }
  // Devuelve { texto, botón a resaltar }
  paso(a, dt, girando) {
    this.t += dt; const T = this.txt, sig = () => { this.e++; this.t = 0; }, h = a.alturaRuedas, p = PISTAS[0];
    switch (this.e) {
      case 0: if (a.mando.acelerador > 0.85) sig(); return { texto: 'Pulgar izquierdo hacia arriba: motor a fondo' };
      case 1: if (!a.enSuelo) sig(); if (a.ias > 46) return { texto: `¡Ahora! ${T.tirar}` }; return { texto: a.ias > 28 ? 'Dejalo correr hasta 170 km/h' : 'El motor empuja. Dejalo correr' };
      case 2: if (a.enSuelo && a.ias < 40) this.e = 1; if (a.mando.tren === 0) sig(); return h > 8 ? { texto: 'Estás volando. Guardá el tren', boton: '#b-tren' } : { texto: `${T.tirarCorto}, suave` };
      case 3: if (h > 235) sig(); return { texto: a.mando.acelerador > 0.9 ? 'Aflojá el motor a 80, así no se calienta' : a.gama < 0.05 ? `Subí hasta 250 metros: ${T.tirar.toLowerCase()}` : 'Bien. Subí hasta 250 metros' };
      case 4: if (Math.abs(a.gama) < 0.05 && this.t > 2.5) sig(); return { texto: `${T.empujar}, hasta que la nariz quede pareja` };
      case 5: if (a.vx < 0 || girando) { this.e = 7; this.t = 0; } else if (a.x > 10000 && a.ias > 107) sig(); else if (this.k === 0 && this.t > 3.5) this.k = 1; else if (this.k === 1 && h < 135) { this.k = 2; this.t = 0; } else if (this.k === 2 && (this.miro || this.t > 9)) this.k = 3; else if (this.k === 3 && h < 72) { this.k = 4; this.t = 0; }
        if (a.x > 10000 || (this.k >= 3 && a.ias < 100)) return { texto: 'Juntá velocidad: motor a 90, nivelado' };
        return this.k === 0 ? { texto: 'Soltá: sigue solo' } : this.k === 1 ? { texto: 'Bajá a 100 metros, rasante sobre el lago' } : this.k === 2 ? { texto: 'Mirá el avión desde otro lado', boton: '#b-camara' } : this.k === 3 ? { texto: '¿Más bajo? 60 metros, si te animás' } : { texto: this.t < 7 ? 'Eso. Mirá la sombra: te dice cuánto falta' : '' };
      case 6: if (girando || a.vx < 0) sig(); return { texto: 'Tocá Media vuelta para volver a la base', boton: '#b-vuelta' };
      case 7: if (!girando && a.vx < 0 && !a.invertido) sig(); return { texto: girando ? 'Un momento panza arriba, es normal' : 'Seguí hasta quedar mirando a la base' };
      case 8: if (a.x < p.x1) { this.e = 10; } if (a.ias < 74 && a.mando.tren === 1) sig(); return a.ias > 74 && a.mando.acelerador > 0.1 ? { texto: 'Motor al mínimo' } : a.ias > 74 ? { texto: 'Nivelado, hasta bajar de 265 km/h' } : { texto: 'Bajá el tren', boton: '#b-tren' };
      case 9: if (a.mando.flaps === 2) sig(); return a.mando.flaps === 0 ? { texto: 'Flaps en 20: sostienen más a baja velocidad', boton: '#b-flaps [data-f="1"]' } : a.ias < 70 && (a.x - p.x1) < 3400 ? { texto: 'Flaps en 50 para aterrizar', boton: '#b-flaps [data-f="2"]' } : this.final(a, p);
      case 10: if (a.enSuelo) sig(); return this.final(a, p);
      case 11: if (!a.enSuelo && h > 6) this.e = 10; return Math.abs(a.vx) > 2 ? (a.mando.acelerador > 0.1 ? { texto: 'Motor al mínimo' } : { texto: 'En tierra. Mantené apretado el freno', boton: '#b-freno' }) : { texto: '' };
    } return { texto: '' };
  }
}

// El primer vuelo no puede quedar trabado: si te pasaste de la pista, damos otra vuelta
export function sePaso(a, p) { const s = Math.sign(a.vx) || 1, h = a.alturaRuedas, resta = s > 0 ? p.x1 - a.x : a.x - p.x0; return !a.enSuelo && resta < 9000 && (resta < 500 && h > 30 || resta < 150 && h > 8 || resta < -40 && h > 2); }

// Después de volver atrás: qué probar distinto
export const CONSEJOS = {
  agua: 'Mirá la altura antes de bajar la nariz', capotaje: 'Esperá a que baje la cola y recién ahí frená', ala: 'Para girar panza arriba hace falta más altura', nariz: 'Levantá la nariz antes, con un poco de motor', helice: 'Frená con la cola apoyada', alaRota: 'Más suave: a esta velocidad el ala no aguanta', otro: 'Llegá bajando a menos de 3 metros por segundo',
};
// El pulgar fantasma: muestra el gesto hasta que lo hacés. 'i+' = izquierdo hacia arriba, 'd-' = derecho hacia abajo
export function dedoDe(g, a, ctl) {
  const ya = performance.now(), G = ya - ctl.usoG < 1200, P = ya - ctl.usoP < 1200, tira = ctl.invertida ? 'd+' : 'd-', empuja = ctl.invertida ? 'd-' : 'd+'; if (g.e === 0) return G ? null : 'i+'; if (g.e === 1 && a.ias > 46) return P ? null : tira; if (g.e === 3 && a.mando.acelerador > 0.9) return G ? null : 'i-'; if (g.e === 3 && a.gama < 0.05 && g.t > 2) return P ? null : tira; if (g.e === 4 && a.gama > 0.06 && g.t > 2) return P ? null : empuja; if (g.e === 8 && a.mando.acelerador > 0.1 && g.t > 1.5) return G ? null : 'i-'; return null;
}

// Nota: cuánto golpeó, dónde tocó, a qué velocidad y si rebotó
export function nota(ap, a) {
  const p = sobrePista(a.x), vs = Math.abs(ap.vs), s = ap.sentido, zona = p ? (s > 0 ? ap.x - p.x0 : p.x1 - ap.x) : -1, largo = Math.abs(a.x - ap.x); let n = 100;
  n -= lim((vs - 0.7) * 16, 0, 45); n -= ap.rebotes * 9; if (!p) n -= 35; else n -= zona < 0 ? 20 : lim((zona - 520) / 28, 0, 20) + lim((120 - zona) / 12, 0, 8); n -= lim((ap.v * 3.6 - 205) / 3, 0, 15); if (a.roto.helice) n -= 25; if (a.roto.tren) n -= 35; n = Math.round(lim(n, 5, 100));
  const titulo = a.roto.tren ? 'Aterrizaje de panza' : a.roto.helice ? 'Entero, menos la hélice' : n >= 93 ? 'Ni se sintió' : n >= 80 ? 'Muy buen aterrizaje' : n >= 62 ? 'Buen aterrizaje' : n >= 40 ? 'Bajó, que no es poco' : vs > 2.4 ? 'Tocaste muy fuerte' : 'Entero, y con eso alcanza';
  const texto = a.roto.tren ? 'El avión va al taller, pero vos caminás.' : vs > 2.4 ? 'Tocaste fuerte. Probá llegar con un poco más de motor y levantar la nariz a unos 5 metros.' : ap.rebotes ? 'Rebotó: suele pasar por llegar rápido. Esperá a que pierda velocidad antes de apoyar.' : !p ? 'Aterrizaste en el campo. Con pista es más fácil.' : zona > 700 ? 'Tocaste muy adentro de la pista. Empezá a bajar un poco antes.' : zona < 0 ? 'Tocaste antes de la pista. Un poco más de motor al final.' : `Apoyaste a ${Math.round(zona / 10) * 10} metros del comienzo de la pista. ${zona < 450 ? 'Justo donde va.' : 'Había lugar de sobra.'}`;
  return { n, titulo, texto, datos: [['Nota', `${n} de 100`], ['Bajabas a', `${vs.toFixed(1).replace('.', ',')} m/s`], ['Tocaste a', `${km(ap.v)} km/h`], ['Rodaste', `${Math.round(largo)} m`], ...(ap.rebotes ? [['Rebotes', String(ap.rebotes)]] : [])] };
}
