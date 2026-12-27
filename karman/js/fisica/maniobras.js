// Media vuelta automática, hecha como la haría un piloto: con las mismas palancas, sin trampas.
// Hacia arriba (medio rizo y medio tonel) si sobra velocidad; hacia abajo si sobra altura.
const PI = Math.PI, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const V_ARRIBA = 104, ALTO_ABAJO = 1150;

export function puedeGirar(a) {
  if (a.enSuelo || a.altura < 60 || a.desmayado || a.roto.ala) return { ok: false, porque: 'altura' };
  if (a.ias >= V_ARRIBA) return { ok: true, modo: 'arriba' };
  if (a.altura > ALTO_ABAJO && a.ias > 62) return { ok: true, modo: 'abajo' };
  return { ok: false, porque: 'velocidad' };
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
