// Lo que se dice y lo que se contesta. También sostiene las escenas que no son de vuelo.
import { h } from './hoja.js';
import { SUB } from './voces-datos.js';
export const SALIR = Symbol('salir');
const $ = (s) => document.querySelector(s), espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const QUIEN = { torre: 'Lu', meca: 'Aníbal', paso: 'Paso del Viento', nora: 'Nora', genaro: 'Genaro', ledesma: 'Ledesma', sabattini: 'Sabattini', irina: 'Irina', duda: 'Duda', braulio: 'Braulio', ponce: 'Ponce', elena: '', yo: '', voz: '', moscu: 'Moscú', tararea: '', joven: '' };

// Una hoja de dibujo a pantalla entera, con el dedo ya traducido a sus medidas
export class Lienzo {
  constructor(D, cont) {
    this.D = D; this.o = h('canvas', {}); cont.append(this.o); this.c = this.o.getContext('2d'); this.dedos = new Map(); this.medir(); const l = (e) => D.k.ctl().local(e);
    this.o.addEventListener('pointerdown', (e) => { e.preventDefault(); D.k.son.arrancar(); try { this.o.setPointerCapture(e.pointerId); } catch { /* sin captura */ } const p = l(e); p.x0 = p.x; p.y0 = p.y; this.dedos.set(e.pointerId, p); this.abajo?.(p, e.pointerId); });
    this.o.addEventListener('pointermove', (e) => { const a = this.dedos.get(e.pointerId); if (!a) return; const p = l(e), q = { ...p, dx: p.x - a.x, dy: p.y - a.y, x0: a.x0, y0: a.y0 }; Object.assign(a, p); this.mueve?.(q, e.pointerId); });
    for (const t of ['pointerup', 'pointercancel']) this.o.addEventListener(t, (e) => { const a = this.dedos.get(e.pointerId); if (!a) return; this.dedos.delete(e.pointerId); this.arriba?.({ ...l(e), x0: a.x0, y0: a.y0 }, e.pointerId); });
  }
  medir() { const r = this.D.k.raiz, d = Math.min(2.5, devicePixelRatio || 1); this.w = r.offsetWidth; this.h = r.offsetHeight; if (this.o.width !== Math.round(this.w * d)) { this.o.width = Math.round(this.w * d); this.o.height = Math.round(this.h * d); } this.d = d; this.c.setTransform(d, 0, 0, d, 0, 0); }
  limpiar(color) { this.medir(); const c = this.c; if (color) { c.fillStyle = color; c.fillRect(0, 0, this.w, this.h); } else c.clearRect(0, 0, this.w, this.h); return c; }
}

export class Dialogo {
  constructor(k) { this.k = k; this.o = $('#dialogo'); this.q = this.o.querySelector('.quien'); this.x = this.o.querySelector('.dice'); this.r = this.o.querySelector('.respuestas'); this.escena = null; this.cont = $('#escena'); }
  alHablar(x, g) {
    x = SUB[x] || x;
    if (this.k.pantalla() === 'escena' || this.fijo) { this.o.hidden = !x && !this.r.children.length; this.q.textContent = x ? QUIEN[g] ?? '' : ''; this.x.textContent = x; return; }
    const v = $('#voz'); v.hidden = !x; v.className = g || ''; v.replaceChildren(); if (x) { const n = QUIEN[g]; if (n) v.append(h('i', {}, n)); v.append(x); }
  }
  // Una línea en voz alta. Se resuelve cuando termina; un toque la adelanta
  // Cada escena trabaja con su propia copia: si se corta, lo que quedaba por decir no aparece en la siguiente
  get muerta() { return this.viva === false; }
  nunca() { return new Promise(() => {}); }
  decir(quien, texto, op = {}) { if (this.muerta) return this.nunca(); return new Promise((ok) => { const V = this.k.voces; V.di(quien, texto, { aire: op.aire ?? true, pausa: op.pausa ?? 0.25, luego: ok }); }); }
  async charla(L) { for (const l of L) { if (this.muerta) return this.nunca(); if (typeof l === 'number') await this.espera(l); else if (typeof l === 'function') await l(); else await this.decir(...l); } }
  // Respuestas a mano. Callarse también es una respuesta: devuelve -1
  elegir(L, calla = '(callar)') { if (this.muerta) return this.nunca(); const tr = (t) => this.k.voces.trad?.(t) ?? t;
    return new Promise((ok) => { const fin = (i) => { this.k.son.clic(); this.r.replaceChildren(); this.o.hidden = true; this.eligiendo = null; ok(i); }; this.o.hidden = false; this.eligiendo = fin; this.r.replaceChildren(...L.map((t, i) => h('button', { on: () => fin(i) }, tr(t))), ...(calla ? [h('button', { class: 'calla', on: () => fin(-1) }, calla)] : [])); });
  }
  // Una escena: def.abrir(contenedor, D) y def.paso(dt, t). Devuelve lo que se pase a D.fin(valor)
  async correr(def) { this.actual?.matar(); const D = Object.create(this); D.viva = true; D.matar = () => { D.viva = false; }; this.actual = D; return D._correr(def); }
  async _correr(def) {
    const k = this.k, base = Object.getPrototypeOf(this); k.telon.classList.add('puesto'); await k.listo?.(); await espera(k.manual() ? 5 : 280); this.cerrarEscena(); k.salirHangar(); k.radio.apagar(); k.voces.callar(); this.cont.replaceChildren(); this.pg = h('p', { class: 'guia', role: 'status', 'aria-live': 'polite' }); this.pie = h('div', { class: 'pie' });
    let ok; const promesa = new Promise((r) => { ok = r; }); this.fin = async (v) => { if (!ok) return; const r = ok; ok = null; this.viva = false; if (def.telon !== false) { k.telon.classList.add('puesto'); await espera(k.manual() ? 5 : 420); } k.voces.callar(); this.cerrarEscena(); r(v); };
    base.escena = def; base.fin = this.fin; base.pg = this.pg; base.pie = this.pie; k.pantallaA('escena'); await def.abrir(this.cont, this); this.cont.append(this.pg, this.pie); if (def.saltar !== false) this.cont.append(h('button', { class: 'saltar', on: () => { k.son.clic(); (def.alSaltar || (() => this.fin(null)))(); } }, def.saltar || 'Saltar')); if (this.alSalir && def.salir !== false && def.saltar !== 'Salir') this.cont.append(h('button', { class: 'saltar salir', on: () => { k.son.clic(); this.fin(SALIR); } }, 'Salir')); k.telon.classList.remove('puesto'); def.empezar?.(this); return promesa;
  }
  cerrarEscena() { if (this.escena) { try { this.escena.cerrar?.(); } catch (e) { console.warn(e); } } const b = Object.hasOwn(this, 'viva') ? Object.getPrototypeOf(this) : this; b.escena = null; this.r.replaceChildren(); this.o.hidden = true; this.cont.replaceChildren(); }
  guia(t) { if (this.pg && this.pg.textContent !== t) this.pg.textContent = t; }
  botones(...L) { this.pie.replaceChildren(...L.filter(Boolean)); }
  async espera(s) { await espera(this.k.manual() ? 1 : s * 1000); if (this.muerta) return this.nunca(); }
}
