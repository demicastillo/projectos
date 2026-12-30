// Las pantallas que no son de vuelo en avión (los cohetes): un lienzo táctil y quién las abre y las cierra.
import { $, h, espera, icono, ICO } from './util.js';
// Una hoja de dibujo a pantalla entera, con el dedo ya traducido a sus medidas
export class Lienzo {
  constructor(D, cont) {
    this.D = D; this.o = h('canvas', {}); cont.append(this.o); this.c = this.o.getContext('2d'); this.dedos = new Map(); this.medir(); const l = (e) => D.k.ctl().local(e);
    this.o.addEventListener('pointerdown', (e) => { e.preventDefault(); D.k.son.arrancar(); try { this.o.setPointerCapture(e.pointerId); } catch { /* sin captura */ } const p = l(e); p.x0 = p.x; p.y0 = p.y; this.dedos.set(e.pointerId, p); this.abajo?.(p, e.pointerId); });
    this.o.addEventListener('pointermove', (e) => { const a = this.dedos.get(e.pointerId); if (!a) return; const p = l(e), q = { ...p, dx: p.x - a.x, dy: p.y - a.y, x0: a.x0, y0: a.y0 }; Object.assign(a, p); this.mueve?.(q, e.pointerId); });
    for (const t of ['pointerup', 'pointercancel']) this.o.addEventListener(t, (e) => { const a = this.dedos.get(e.pointerId); if (!a) return; this.dedos.delete(e.pointerId); this.arriba?.({ ...l(e), x0: a.x0, y0: a.y0 }, e.pointerId); });
  }
  medir() { const r = this.D.k.raiz, d = Math.min(2.5, devicePixelRatio || 1); this.w = r.offsetWidth; this.h = r.offsetHeight; if (this.o.width !== Math.round(this.w * d)) { this.o.width = Math.round(this.w * d); this.o.height = Math.round(this.h * d); } this.d = d; this.c.setTransform(d, 0, 0, d, 0, 0); }
  limpiar() { this.medir(); this.c.clearRect(0, 0, this.w, this.h); return this.c; }
}
export class Escenario {
  constructor(k) { this.k = k; this.cont = $('#escena'); this.escena = null; }
  // def: { abrir(contenedor, D), paso(dt, t), pausa(), cerrar() }. Se resuelve cuando alguien llama a fin(valor)
  async correr(def) {
    const k = this.k, t = k.telon.classList; t.add('puesto'); await espera(k.manual() ? 5 : 280); k.salirDeVuelo(); this.cont.replaceChildren(); this.pg = h('p', { class: 'guia', role: 'status', 'aria-live': 'polite' }); let listo; const promesa = new Promise((r) => { listo = r; });
    this.fin = async (v) => { if (!listo) return; const r = listo; listo = null; t.add('puesto'); await espera(k.manual() ? 5 : 300); def.cerrar?.(); this.escena = null; this.cont.replaceChildren(); r(v); };
    this.escena = def; await def.abrir(this.cont, this); this.cont.append(this.pg, h('button', { class: 'saltar', 'aria-label': 'Pausa', html: icono(ICO.pausa), on: () => { k.son.clic(); def.pausa(); } })); k.pantallaA('escena'); t.remove('puesto'); return promesa;
  }
  guia(x) { if (this.pg && this.pg.textContent !== x) this.pg.textContent = x; }
}
