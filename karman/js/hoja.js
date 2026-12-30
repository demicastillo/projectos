// La ventana del juego: una sola, en horizontal, con columnas. Si algo no entra, se corre con el dedo.
import { $, h, deslizar } from './util.js';
export { h };
export class Hoja {
  constructor(son, local) {
    this.o = $('#hoja'); this.son = son; this.cuerpo = this.o.querySelector('.cuerpo'); this.salida = true; this.o.querySelector('.cerrar').onclick = () => { this.son.clic(); this.cerrar(); }; deslizar(this.cuerpo, local, 'y');
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.abierta && this.salida !== false) { e.stopImmediatePropagation(); this.cerrar(); } }, true);
  }
  get abierta() { return !this.o.hidden; }
  // d: { titulo, sub, pestanas: [[id, nombre]], pestana, cuerpo: [nodos], pie: [nodos], alCerrar, cerrable }
  abrir(d) {
    const clave = d.titulo + (d.pestana || ''), y = this.abierta && this.clave === clave ? this.cuerpo.scrollTop : 0, q = (s) => this.o.querySelector(s); this.clave = clave; this.salida = d.cerrable; this.alCerrar = d.alCerrar; q('h2').textContent = d.titulo; q('header p').textContent = d.sub || ''; q('.cerrar').hidden = d.cerrable === false;
    q('nav').replaceChildren(...(d.pestanas || []).map(([id, n]) => h('button', { class: id === d.pestana ? 'activo' : '', on: () => { this.son.clic(); d.alCambiar(id); } }, n))); this.cuerpo.replaceChildren(...[].concat(d.cuerpo).filter(Boolean)); q('footer').replaceChildren(...(d.pie || []).filter(Boolean)); if (!this.abierta) this.son.clic(); this.o.hidden = false; this.cuerpo.scrollTop = y;
  }
  cerrar(callado) { if (!this.abierta) return; this.o.hidden = true; const f = this.alCerrar; this.alCerrar = null; if (!callado) f?.(); }
}
// Una fila de opciones: nombre a la izquierda, botones a la derecha
export const fila = (nombre, ops, valor, poner) => h('div', { class: 'fila' }, h('b', {}, nombre), h('div', { class: 'ops' }, ops.map(([v, t]) => h('button', { class: v === valor ? 'activo' : '', 'aria-pressed': String(v === valor), on: () => poner(v) }, t))));
export const boton = (t, f, rojo, no) => h('button', { class: 'bot' + (rojo ? ' rojo' : ''), on: f, disabled: no }, t);
export const tabla = (F) => h('table', {}, h('tbody', {}, F.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v)))));
