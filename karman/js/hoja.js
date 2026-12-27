// Hojas de papel: la única ventana del juego. Una lista de cosas para elegir, con pestañas y pie.
const $ = (s) => document.querySelector(s);
export const h = (tag, at = {}, ...hijos) => { const e = document.createElement(tag); for (const k in at) { const v = at[k]; if (v === undefined || v === false) continue; if (typeof v === 'function') e[k === 'on' ? 'onclick' : k] = v; else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...hijos.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e; };
export class Hoja {
  constructor(son) { this.o = $('#hoja'); this.son = son; this.o.querySelector('.cerrar').onclick = () => { this.son.clic(); this.cerrar(); }; this.o.addEventListener('click', (e) => { if (e.target === this.o && this.salida !== false) this.cerrar(); }); addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.abierta && this.salida !== false) { e.stopImmediatePropagation(); this.cerrar(); } }, true); }
  get abierta() { return !this.o.hidden; }
  // d: { titulo, sub, pestanas: [[id, nombre]], pestana, cuerpo: [nodos], pie: [nodos], alCerrar, cerrable }
  abrir(d) {
    const antes = this.abierta && this.clave === d.titulo + (d.pestana || ''), y = antes ? this.o.querySelector('.cuerpo').scrollTop : 0; this.clave = d.titulo + (d.pestana || ''); this.salida = d.cerrable; this.alCerrar = d.alCerrar; this.o.querySelector('h2').textContent = d.titulo; this.o.querySelector('header p').textContent = d.sub || ''; this.o.querySelector('.cerrar').hidden = d.cerrable === false;
    this.o.querySelector('nav').replaceChildren(...(d.pestanas || []).map(([id, n]) => h('button', { class: id === d.pestana ? 'activo' : '', on: () => { this.son.hoja(); d.alCambiar(id); } }, n))); this.o.querySelector('nav .activo')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    this.o.querySelector('.cuerpo').replaceChildren(...[].concat(d.cuerpo).filter(Boolean)); this.o.querySelector('footer').replaceChildren(...(d.pie || []).filter(Boolean)); if (!this.abierta) this.son.hoja(); this.o.hidden = false; this.o.querySelector('.cuerpo').scrollTop = y;
  }
  cerrar(callado) { if (!this.abierta) return; this.o.hidden = true; const f = this.alCerrar; this.alCerrar = null; if (!callado) f?.(); }
}
// Una fila de opciones: nombre a la izquierda, botoncitos a la derecha
export const fila = (nombre, ops, valor, poner) => h('div', { class: 'fila' }, h('b', {}, nombre), h('div', { class: 'ops' }, ops.map(([v, t]) => h('button', { class: v === valor ? 'activo' : '', 'aria-pressed': v === valor, on: () => poner(v) }, t))));
export const boton = (t, f, rojo, no) => h('button', { class: 'bot' + (rojo ? ' rojo' : ''), on: f, disabled: no }, t);
export const lista = (L) => h('div', { class: 'lista' }, L.map((x) => h('button', { class: [x.cerrado && 'cerrado', x.elegido && 'elegido', x.dib && 'dib'].filter(Boolean).join(' '), on: x.f }, x.dib || null, h('b', {}, x.n), x.nota ? h('em', { class: x.sello ? 'sello' : '' }, x.nota) : h('i'), x.d ? h('span', {}, x.d) : null)));
export const tabla = (F) => h('table', {}, h('tbody', {}, F.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v)))));
