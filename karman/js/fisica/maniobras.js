// Media vuelta automática, hecha como la haría un piloto: con las mismas palancas, sin trampas.
// Hacia arriba (medio rizo y medio tonel) si sobra velocidad; hacia abajo si sobra altura.
const PI = Math.PI, lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const CAZAS = ['p51d', 'spitfire', 'bf109', 'fw190'];
const V_ARRIBA = 104, ALTO_ABAJO = 1150;

export function puedeGirar(a) {
  if (a.enSuelo || a.altura < 25 || a.desmayado || a.roto.ala) return { ok: false, porque: 'altura' };
  if (!CAZAS.includes(a.d.id)) return a.va > (a.d.velocidades.perdida || 40) * 1.02 ? { ok: true, modo: 'plano' } : { ok: false, porque: 'velocidad' };
  if (a.ias >= V_ARRIBA) return { ok: true, modo: 'arriba' };
  if (a.altura > ALTO_ABAJO && a.ias > 62) return { ok: true, modo: 'abajo' };
  return a.ias > 50 ? { ok: true, modo: 'plano' } : { ok: false, porque: 'velocidad' };
}

export class MediaVuelta {
  constructor(a, modo) {
    this.a = a; this.modo = modo; this.fase = modo === 'arriba' ? 'tirar' : 'rolar'; this.t = 0; this.fin = false; this.previo = a.mando.acelerador;
    this.dir = Math.sign(a.vx) || 1; if (modo === 'abajo') a.medioTonel();
  }
  paso(dt) {
    const a = this.a, m = a.mando; this.t += dt; if (this.fin) return;
    // Cuánto apunta la trayectoria hacia el lado nuevo: 1 = ya está de vuelta y nivelado
    const vuelto = -a.vx * this.dir / Math.max(1, Math.hypot(a.vx, a.vy)), sube = a.vy / Math.max(1, Math.hypot(a.vx, a.vy));
    if (this.fase === 'rolar') { m.cabeceo = 0; m.acelerador = 0.25; if (Math.abs(a.phiObjetivo - a.phi) < 0.25) this.fase = 'tirar'; } else if (this.fase === 'tirar') {
      if (this.modo === 'arriba') { m.acelerador = 1; m.emergencia = true; }
      // Tira suave si va lento y no pasa de unas 4,5 G
      const objetivo = this.modo === 'arriba' ? lim(a.ias / 27, 2.2, 4.4) : lim(a.ias / 26, 2.4, 4.6); this.g = (this.g ?? 0.45) + (objetivo - (a.nzAero ?? 1)) * dt * 0.7; this.g = lim(this.g, 0.15, 1); m.cabeceo = this.g;
      if (vuelto > 0.93 && (this.modo === 'arriba' ? sube < 0.10 : sube > -0.045)) { m.cabeceo = 0; if (this.modo === 'arriba') { a.medioTonel(); this.fase = 'enderezar'; } else this.terminar(); }
    } else if (this.fase === 'enderezar') { m.cabeceo = 0; if (Math.abs(a.phiObjetivo - a.phi) < 0.12) this.terminar(); }
    if (this.t > 40 || a.desmayado || a.estrellado || a.enSuelo) this.terminar();
  }
  terminar() { this.fin = true; const m = this.a.mando; m.cabeceo = 0; m.emergencia = false; m.acelerador = Math.max(0.55, this.previo); }
}

// Viraje inclinado: el avión sale del plano del dibujo, da la vuelta alrededor de un punto y vuelve mirando al otro lado.
// Radio y tiempo salen de la cuenta real: giro = g·tan(inclinación) / velocidad
export class Viraje {
  constructor(a, inclina = a.d.masaVacia > 6000 || a.d.id === 'planeador' ? 0.9 : a.d.masaVacia < 900 ? 0.95 : 1.17) {
    this.a = a; this.fin = false; this.propio = true; this.modo = 'plano'; this.dir = Math.sign(a.vx) || 1; this.V = Math.hypot(a.vx, a.vy); this.psi = 0; this.banco = 0; this.meta = inclina; this.t = 0; this.previo = a.mando.acelerador; this.vy = a.vy; a.z ??= 0; a.giro = { psi: 0, banco: 0, dir: this.dir }; this.phi0 = a.phi; a.theta0 = 0;
  }
  paso(dt) {
    const a = this.a, d = a.d; if (this.fin) return; this.t += dt; const V = this.V, falta = Math.PI - this.psi, w = 9.80665 * Math.tan(this.banco) / V, freno = w * w / (2 * 0.9 * 9.8 / V) + 0.04; this.banco += lim((falta > freno ? this.meta : 0.05) - this.banco, -0.9 * dt, 0.9 * dt);
    this.psi += w * dt; const n = 1 / Math.cos(this.banco), h = a.altura, pend = a.e.suelo(a.x + Math.cos(this.psi) * this.dir * V * 4) - a.e.suelo(a.x), meta = h < 60 || pend > 5 ? lim(pend / 4 + (70 - h) * 0.12, 0, 9) : 0; this.vy += (meta - this.vy) * Math.min(1, dt * 0.9);
    const T = a.actualizarMotor(dt), cl = a.masa * 9.80665 * n / Math.max(200, 0.5 * a.aire.rho * V * V * d.superficie), cd = d.cd0 + cl * cl / (Math.PI * d.oswald * d.envergadura ** 2 / d.superficie) + d.cdTren * a.tren + d.cdFlaps * (a.flaps / d.flapsMax) ** 1.6; const ac = (T - 0.5 * a.aire.rho * V * V * d.superficie * cd) / a.masa - 9.8 * this.vy / V; this.V = Math.max((d.velocidades.perdida || d.velocidades.aproximacion * 0.78) * Math.sqrt(n) * 1.03, V + ac * dt);
    a.t += dt; a.x += Math.cos(this.psi) * this.dir * V * dt; a.z -= Math.sin(this.psi) * V * dt * 0.1; a.y += this.vy * dt; a.vx = Math.cos(this.psi) * this.dir * V; a.vy = this.vy; a.actualizarAire(); a.va = a.ua = V; a.wa = 0; a.q = 0.5 * a.aire.rho * V * V; a.mach = V / a.aire.a; a.alfa = Math.min(0.2, cl / 5.2 - 0.03); a.nz = a.nzAero = n; a.omega = 0; a.tiempoEnAire += dt;
    if (a.enSuelo) a.enSuelo = false; const flM = d.flaps[a.mando.flaps]; a.flaps += lim(flM - a.flaps, -d.flapsMax / d.tiempoFlaps * dt, d.flapsMax / d.tiempoFlaps * dt); if (!d.trenFijo && !a.roto.tren) a.tren += lim(a.mando.tren - a.tren, -dt / d.tiempoTren, dt / d.tiempoTren);
    Object.assign(a.giro, { psi: this.psi, banco: this.banco, alfa: a.alfa + this.vy / V }); a.theta = this.dir > 0 ? a.alfa + this.vy / V : Math.PI - a.alfa - this.vy / V;
    if (this.psi >= Math.PI - 0.012 || this.t > 60) this.terminar(); if (a.altura < 1.5) { this.terminar(); }
  }
  terminar() { if (this.fin) return; this.fin = true; const a = this.a, volvio = this.psi > Math.PI / 2, s = volvio ? -this.dir : this.dir; a.giro = null; a.phi = a.phiObjetivo = s < 0 ? Math.PI : 0; a.p = 0; const gama = Math.atan2(this.vy, this.V); a.vx = s * this.V * Math.cos(gama); a.vy = this.vy; a.theta = s > 0 ? gama : Math.PI - gama; a.actualizarAire(); a.equilibrar(this.V, gama); a.omega = 0; a.mando.cabeceo = 0; a.mando.acelerador = this.previo; }
}
