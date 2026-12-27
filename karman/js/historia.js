// El hilo de la historia: qué escena sigue, qué se decidió y cómo se sale y se vuelve a entrar.
import { h, boton, lista, fila } from './hoja.js';
import { SALIR } from './dialogo.js';
import { revisar } from './revision.js';
import { enNegro } from './historia/comun.js';
import { ACTA } from './historia/acta.js';
import { C0 } from './historia/c0.js';
import { C1 } from './historia/c1.js';
import { C2 } from './historia/c2.js';
import { C3 } from './historia/c3.js';
import { C4 } from './historia/c4.js';
import { C5 } from './historia/c5.js';
import { C6 } from './historia/c6.js';
import { C7 } from './historia/c7.js';
const CAPS = [C0, C1, C2, C3, C4, C5, C6, C7].filter(Boolean), espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const PAJAROS = ['Chimango', 'Benteveo', 'Hornero', 'Carancho', 'Chingolo', 'Calandria', 'Martineta', 'Biguá'];

export class Historia {
  constructor(k) {
    this.k = k; this.L = CAPS.flatMap((c, i) => c.escenas.map((e, j) => ({ ...e, cap: i, prim: j === 0, ult: j === c.escenas.length - 1 }))); this.jugando = false;
    k.voces.trad = (t) => this.trad(t); this.vestir();
  }
  get est() { const e = this.k.bit.x.hist ||= { p: 0, v: {}, tachadas: [] }; e.v ||= {}; e.tachadas ||= []; return e; }
  get v() { return this.est.v; }
  get x() { return this.k.bit.x; }
  get pj() { return this.x.pj || { nombre: 'Arrieta', hijo: true, ave: 'Chimango' }; }
  get D() { return this.k.dia; }
  // {i}: el indicativo. {él|ella}: según quién sea
  trad(t) { return t.includes('{') ? t.replace(/\{i\}/g, this.pj.ave).replace(/\{n\}/g, this.pj.nombre).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, a, b) => (this.pj.hijo ? a : b)) : t; }
  guardar() { this.k.bit.guardar(); }
  tachar(n) { if (!this.est.tachadas.includes(n)) this.est.tachadas.push(n); this.guardar(); }
  // ————— Correr —————
  async seguir() {
    if (this.jugando) return; this.jugando = true; this.k.hoja.cerrar(true); this.D.alSalir = true; let fin = false;
    try {
      while (this.est.p < this.L.length) {
        const e = this.L[this.est.p]; if (e.prim && e.cap > 0 && !e.sinTitulo) await this.D.correr(enNegro(this, [CAPS[e.cap].titulo, CAPS[e.cap].fecha || '']));
        await e.corre(this); this.est.p++; this.est.t = Date.now(); this.guardar(); if (e.ult && e.cap > 0 && this.est.p < this.L.length && !e.sinCorte) { if (!await this.entreCapitulos(e.cap)) break; }
      } fin = this.est.p >= this.L.length;
    } catch (e) { if (e !== SALIR) console.error(e); }
    this.jugando = false; this.D.alSalir = false; this.D.actual?.matar(); this.k.hangar('general'); return fin;
  }
  async repetir(i) { if (this.jugando) return; this.jugando = true; this.k.hoja.cerrar(true); this.D.alSalir = true; const copia = JSON.stringify(this.est.v); try { await this.L[i].corre(this); } catch (e) { if (e !== SALIR) console.error(e); } this.est.v = JSON.parse(copia); this.guardar(); this.jugando = false; this.D.alSalir = false; this.k.hangar('general'); }
  async entreCapitulos(n) { const k = this.k; const r = await this.escena({ saltar: false, salir: false, async abrir(cont) { cont.append(h('div', { class: 'negro' }, h('p', {}, CAPS[n].cierre || ''))); }, empezar: (D) => { D.botones(boton('Seguir', () => D.fin(1), true), boton('Al hangar', () => D.fin(2))); }, sonido() { k.son.quieto(); } }); return r === 1; }
  async escena(def) { const r = await this.D.correr(def); if (r === SALIR) throw SALIR; return r; }
  // Un vuelo de la historia. directo: al cumplirlo sigue sin cartel
  vuelo(m, op = {}) {
    return new Promise((ok, mal) => {
      const k = this.k; let gano = null; const fin = m.fin; const q = { modo: 'historia', titulo: '', asistido: k.op.manejo !== 'realista', ...m,
        fin: (J) => { const r = fin?.(J) || {}; m.alCumplir?.(J, r); return r; },
        alGanar: (J, r, f) => { gano = { r, f, J, e: J.e }; if (op.directo) { setTimeout(() => ok(gano), k.med?.manual ? 5 : (op.demora ?? 900)); return true; } return false; },
        alSalir: () => { k.voces.callar(); k.raiz.classList.remove('sinRelojes', 'sinPanel'); if (gano) ok(gano); else mal(SALIR); } };
      k.volar(q);
    });
  }
  // Un ruido de fondo que dura lo que dura la escena
  capa(id, ...q) { return (this.capas ||= {})[id] ||= this.k.son.capa(...q); }
  // La campera y el casco que se eligieron
  vestir() { const p = this.pj, E = this.k.esc(); E.traje = this.x.pj && [[0x4a3322, 0x24344f, 0xb9ac8a][p.campera || 0], [0x3a2517, 0xd8d3c4, 0x8e2016][p.casco || 0]]; E.vestir?.(); }
  // Elegir con costo antes de salir
  preparar(e) {
    return new Promise((ok, mal) => { const k = this.k, d = {}; for (const q of e.dec || []) d[q.k] = q.ini ?? q.ops[0][0]; let hecho = false; const pinta = () => k.hoja.abrir({ titulo: e.titulo, sub: e.sub || '', cerrable: false, cuerpo: [h('p', { class: 'mano' }, this.trad(e.texto || '')), e.parte ? h('div', { class: 'fila' }, h('b', {}, 'El tiempo'), h('div', {}, boton('Escuchar otra vez', () => { k.voces.callar(); for (const l of e.parte) k.voces.di('paso', l); }))) : null, ...(e.dec || []).flatMap((q) => [fila(q.n, q.ops, d[q.k], (v) => { d[q.k] = v; k.son.clic(); pinta(); }), q.nota ? h('p', { class: 'nota' }, q.nota) : null])], pie: [boton('Salir', () => { if (hecho) return; hecho = true; k.voces.callar(); k.hoja.cerrar(true); mal(SALIR); }), boton(e.boton || 'Preparar el avión', () => { if (hecho) return; hecho = true; k.voces.callar(); k.hoja.cerrar(true); ok(d); }, true)] }); pinta(); });
  }
  async revisar(avion, fallas, op) { const r = await revisar(this.D, avion, fallas, op); if (r === SALIR) throw SALIR; return r || []; }
  // ————— Lo que se ve en la libreta —————
  hoja(re) {
    const e = this.est, L = []; if (e.p === 0) return [[h('p', { class: 'mano' }, 'La libreta está en blanco.')], [boton('Empezar la historia', () => this.seguir(), true)]];
    const s = this.L[e.p]; for (let c = 1; c < CAPS.length; c++) { const Q = this.L.map((q, i) => [q, i]).filter(([q, i]) => q.cap === c && i < e.p && q.t); if (!Q.length) continue; L.push(h('p', { class: 'sub' }, CAPS[c].titulo), lista(Q.map(([q, i]) => ({ n: q.t, d: '', nota: 'otra vez', f: () => this.repetir(i) })))); }
    if (e.v.acta) L.push(h('p', { class: 'sub' }, 'Acta 51/17'), h('ol', { class: 'acta' }, ...ACTA.map((t, i) => h('li', { class: e.tachadas.includes(i + 1) ? 'tachada' : '' }, t))));
    return [L, s ? [boton(s.t ? `Seguir: ${s.t}` : 'Seguir', () => this.seguir(), true)] : [h('p', {}, 'El parte de mañana sale a las siete.')]];
  }
}
