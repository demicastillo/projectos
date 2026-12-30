// Virajes: el avión sale del plano del dibujo, da la vuelta alrededor de un punto y vuelve mirando al otro lado.
const PI = Math.PI, lim = (v, a, b) => Math.min(b, Math.max(a, v));

export function puedeVirar(a) {
  if (a.enSuelo || a.desmayado || a.roto.ala || a.giro) return 'no';
  if (a.altura < 12) return 'altura'; const v = a.d.velocidades.perdida || a.d.velocidades.aproximacion * 0.78;
  return a.va > v * 1.12 ? '' : 'velocidad';
}
// El viraje del jugador: la palanca manda cuánto se inclina y si sube o baja. Llevándola adelante se arrepiente y vuelve.
export class Vuelta {
  constructor(a) {
    this.a = a; this.fin = false; this.propio = true; this.dir = Math.sign(a.vx) || 1; this.V = Math.hypot(a.vx, a.vy); this.psi = 0; this.banco = 0; this.gama = Math.asin(lim(a.vy / Math.max(1, this.V), -0.9, 0.9)); this.t = 0; a.z ??= 0; a.giro = { psi: 0, banco: 0, dir: this.dir }; a.adrede = false;
  }
  paso(dt) {
    const a = this.a, d = a.d, G = 9.80665; if (this.fin) return; this.t += dt; a.t += dt; const p = a.mando.punta, V = this.V, S = d.superficie, peso = a.masa * G, mag = p ? Math.min(1, Math.hypot(p.x, p.y)) : 1, empuja = p && mag > 0.3 && p.x * this.dir > 0.35; if (!empuja) this.suelto = true; const adelante = empuja && this.suelto && this.psi < 2.2; // si ya venía apretada hacia adelante, no cuenta como arrepentirse
    const T = a.actualizarMotor(dt), q = 0.5 * a.aire.rho * V * V, nSus = 0.95 * a.clMaxActual() * q * S / peso, nMax = Math.max(1.02, Math.min(d.gLimite * 0.82, nSus)), nPide = 1 + (nMax - 1) * (mag < 0.15 ? 0.7 : 0.45 + 0.55 * mag);
    let tope = Math.acos(1 / Math.max(1.02, nPide)); const ala = d.envergadura / 2, h = a.alturaRuedas; tope = Math.min(tope, Math.asin(lim((h - 1) / ala, 0.05, 1))); // cerca del piso no se puede inclinar tanto
    const meta = adelante ? 0 : PI, falta = meta - this.psi, w = G * Math.tan(this.banco) / V, rolido = Math.min(2.2, d.rolido * 0.14 * Math.min(134, V) / d.envergadura) * 1.1, freno = Math.abs(w * this.banco) / (2 * rolido) + 0.03;
    const bMeta = Math.abs(falta) > freno ? tope * Math.sign(falta) : 0.06 * Math.sign(falta); this.banco += lim(bMeta - this.banco, -rolido * dt, rolido * dt); this.psi += w * dt;
    const n = 1 / Math.cos(this.banco), pideG = p && mag > 0.15 ? lim(p.y, -0.7, 0.7) * 0.5 * (d.gLimite > 4.5 ? 1 : 0.5) : 0, bajo = h < 40 ? Math.max(0, (40 - h) * 0.006) : 0, gM = Math.max(pideG, bajo); this.gama += lim(gM - this.gama, -0.35 * dt, 0.35 * dt);
    const cl = peso * n / Math.max(200, q * S), cd = d.cd0 + (a.cdExtra || 0) + cl * cl / (PI * d.oswald * d.envergadura ** 2 / S) + d.cdTren * a.tren + d.cdFlaps * (a.flaps / d.flapsMax) ** 1.6;
    this.V = Math.max((d.velocidades.perdida || d.velocidades.aproximacion * 0.78) * 1.02, V + ((T - q * S * cd) / a.masa - G * Math.sin(this.gama)) * dt);
    const vh = this.V * Math.cos(this.gama), vx = Math.cos(this.psi) * this.dir * vh, vy = this.V * Math.sin(this.gama); a.x += vx * dt; a.z -= Math.sin(this.psi) * vh * dt * 0.14; a.y += vy * dt; a.vx = vx; a.vy = vy;
    a.actualizarAire(); a.va = a.ua = this.V; a.wa = 0; a.q = 0.5 * a.aire.rho * this.V * this.V; a.mach = this.V / a.aire.a; a.alfa = Math.min(0.24, cl / 5.2 - 0.03); a.nz = a.nzAero = n; a.omega = 0; a._sep = 0; a.tiempoEnAire += dt; a.enSuelo = false; a.fisiologia(dt);
    const fM = d.flaps[a.mando.flaps]; a.flaps += lim(fM - a.flaps, -d.flapsMax / d.tiempoFlaps * dt, d.flapsMax / d.tiempoFlaps * dt); if (!d.trenFijo && !a.roto.tren) a.tren += lim(a.mando.tren - a.tren, -dt / d.tiempoTren, dt / d.tiempoTren);
    const m = this.psi > PI / 2; Object.assign(a.giro, { psi: this.psi, banco: this.banco, alfa: a.alfa + this.gama }); a.theta = m === this.dir > 0 ? PI - a.alfa - this.gama : a.alfa + this.gama; a.phi = a.phiObjetivo = m === this.dir > 0 ? PI : 0;
    if (Math.abs(falta) < 0.015 || this.t > 70 || a.altura < 1.2) this.terminar();
  }
  terminar() { if (this.fin) return; this.fin = true; const a = this.a, s = this.psi > PI / 2 ? -this.dir : this.dir; a.giro = null; a.phi = a.phiObjetivo = s < 0 ? PI : 0; a.p = 0; a.vx = s * this.V * Math.cos(this.gama); a.vy = this.V * Math.sin(this.gama); a.theta = s > 0 ? this.gama : PI - this.gama; a.actualizarAire(); a.equilibrar(this.V, this.gama); a.omega = 0; }
}

// El viraje de los pilotos automáticos: siempre completo.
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
