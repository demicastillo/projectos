// El portaaviones: una pista de 250 metros que sube y baja. Navega contra el viento, hacia la izquierda.
import { AGUA } from './mundo/relieve.js';
const CUB = 17, LARGO = 262, CENTRO = 91000; // altura de la cubierta sobre el agua, eslora
export const BARCO = { x0: CENTRO - LARGO / 2, x1: CENTRO + LARGO / 2, h: AGUA + CUB };
const SUP = { friccion: 0.85, rodadura: 0.02, rugosidad: 0, agua: false, tipo: 'asfalto' };
// Cuatro cables cerca de la popa, que es por donde se llega
export const CABLES = [0, 1, 2, 3].map((i) => BARCO.x1 - 42 - i * 13);
export function ponerBarco(J, si = true, mar = 0) {
  J.barco = null; J.entorno.barco = null; if (!si) return null;
  const b = { ...BARCO, sup: SUP, t: 0, mar, c: null, pista: { id: 'barco', nombre: 'Portaaviones', barco: true, x0: BARCO.x0, x1: BARCO.x1, h: BARCO.h }, cable: 0, fallo: false };
  b.c = J.cosas.poner('portaaviones', CENTRO, AGUA, 0, { giro: 0, sombra: true }); b.c.o.receiveShadow = true; b.escolta = [J.cosas.poner('destructor', CENTRO + 900, AGUA, -520, { giro: 0 }), J.cosas.poner('destructor', CENTRO - 1300, AGUA, -900, { giro: 0 })];
  b.paso = (dt) => {
    b.t += dt; const v = Math.sin(b.t * 0.62) * 0.65 + Math.sin(b.t * 0.41 + 1) * 0.35; b.h = BARCO.h + v * b.mar; b.pista.h = b.h; b.c.y = AGUA + v * b.mar; b.c.giro = Math.sin(b.t * 0.5) * b.mar * 0.0028; const r = Math.random, P = J.esc.part, a = J.a;
    if (Math.abs(a.x - CENTRO) < 3000) { if (r() < dt * 26) P.echar('agua', b.x0 - 1 + r() * 5, AGUA + 0.4, (r() < 0.5 ? 1 : -1) * (3 + r() * 5), 6 + r() * 6, 1 + r() * (2 + b.mar * 2), (r() - 0.5) * 5, 1.4 + r()); if (r() < dt * 16) P.echar('agua', b.x1 + r() * 14, AGUA + 0.2, r() * 16 - 8, 8, 0.4, 0, 2); }
    enganche(J, b, dt);
  }; J.barco = b; J.entorno.barco = b; return b;
}
// El gancho agarra un cable si tocás donde están. Si no agarra ninguno, hay que irse de nuevo
function enganche(J, b, dt) {
  const a = J.a, s = Math.sign(a.vx); if (a.estrellado || a.giro) return; const X = a.x + 4.5 * -s, sobre = a.x > b.x0 && a.x < b.x1 + 6;
  if (a.alturaRuedas > 4) b.vino = true; // solo agarra al que llega volando, no al que despega
  if (!b.cable) { if (b.vino && s < 0 && a.mando.tren && sobre && (a.enSuelo || a.alturaRuedas < 0.8) && Math.abs(a.vx) > 12 && (b.xa ?? X) > X) { const i = CABLES.findIndex((c) => (b.xa ?? X) >= c && X < c); if (i >= 0) { b.cable = i + 1; b.n = i + 1; a.enganchado = true; J.son.crujido(); J.son.golpe(0.7, 60); J.camara.sacudon += 2.5; navigator.vibrate?.(180); J.decir(`Cable ${i + 1}`, 2.5); } else if (X < CABLES[3] - 12 && Math.abs(a.vx) > 22 && !b.aviso && a.mando.acelerador < 0.7) { b.aviso = 1; J.decir('¡No agarró! Motor a fondo y arriba', 3); } } }
  else { const v = Math.abs(a.vx); if (v > 0.6) a.fuerzaExtra = [-s * a.masa * Math.min(24, 5 + v * 0.62), 0]; else { a.fuerzaExtra = null; b.cable = 5; } if (b.cable === 5 && a.mando.acelerador > 0.4) { b.cable = 0; b.xa = undefined; b.vino = false; a.enganchado = false; } }
  b.xa = X; if (!a.enSuelo && a.alturaRuedas > 2) { if (a.altura > 30) b.aviso = 0; if (b.cable) { b.cable = 0; a.enganchado = false; a.fuerzaExtra = null; } }
}
