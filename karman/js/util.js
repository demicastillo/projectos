// Ayudas chicas que usa todo el mundo.
export const $ = (s) => document.querySelector(s);
export const lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const h = (tag, at = {}, ...hijos) => { const e = document.createElement(tag); for (const k in at) { const v = at[k]; if (v === undefined || v === false || v === null) continue; if (typeof v === 'function') e[k === 'on' ? 'onclick' : k] = v; else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...hijos.flat(3).filter((x) => x !== null && x !== undefined && x !== false)); return e; };
export const miles = (v) => Math.round(v).toLocaleString('es-AR');
export const coma = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−');
export const km = (m) => (Math.abs(m) >= 950 ? `${coma(m / 1000, Math.abs(m) >= 19500 ? 0 : 1)} km` : `${Math.round(m / 10) * 10} m`);
export const reloj = (s, dec = true) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${dec ? ',' + Math.floor(s * 10 % 10) : ''}`;
export const icono = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICO = {
  camara: '<path d="M3 7h4l2-2.5h6L17 7h4v12H3z"/><circle cx="12" cy="13" r="3.6"/>', pausa: '<path d="M8.5 5v14M15.5 5v14"/>', atras: '<path d="M14.5 5 8 12l6.5 7"/>', sigue: '<path d="M9.5 5 16 12l-6.5 7"/>', cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  tren: '<circle cx="12" cy="16" r="4.6"/><path d="M12 11.4V3.5M7.5 3.5h9"/>', flaps: '<path d="M3 9c5-2.6 9-2.2 12 .2"/><path d="m16 10.5 4.5 5.5"/>', freno: '<circle cx="12" cy="12" r="7.6"/><path d="M12 7.6v5.6M12 16v.2"/>', rolar: '<path d="M4 12h16"/><path d="M17.5 7A7.6 7.6 0 0 0 6.6 7M6.4 3.6v3.6H10M6.5 17a7.6 7.6 0 0 0 10.9 0M17.6 20.4v-3.6H14"/>', virar: '<path d="M4 18.5h9.5a5.4 5.4 0 0 0 0-10.8H6M9.4 4.2 5.8 7.7l3.6 3.5"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>', estrella: '<path d="m12 3.6 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.100-6L3.400 9.900l6-.8z"/>',
};
// Arrastre hecho a mano: anda igual con el teléfono parado, cuando el juego va girado por CSS. eje: 'x' o 'y'
export function deslizar(el, local, eje = 'x') {
  const S = eje === 'x' ? 'scrollLeft' : 'scrollTop'; let id = null, x0 = 0, s0 = 0, v = 0, ux = 0, ut = 0, corrio = false, cuadro = 0; el.classList.add('desliza');
  const inercia = () => { v *= 0.94; el[S] -= v * 16; if (Math.abs(v) > 0.02) cuadro = requestAnimationFrame(inercia); };
  el.addEventListener('pointerdown', (e) => { if (id !== null || e.target.type === 'range') return; id = e.pointerId; const p = local(e)[eje]; x0 = ux = p; s0 = el[S]; ut = e.timeStamp; v = 0; corrio = false; cancelAnimationFrame(cuadro); });
  addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const p = local(e)[eje], d = p - x0; if (!corrio && Math.abs(d) > 9) { corrio = true; el.classList.add('corriendo'); } if (corrio) { el[S] = s0 - d; const dt = Math.max(1, e.timeStamp - ut); v = v * 0.6 + (p - ux) / dt * 0.4; ux = p; ut = e.timeStamp; } });
  const fin = (e) => { if (e.pointerId !== id) return; id = null; if (corrio) { inercia(); setTimeout(() => { el.classList.remove('corriendo'); corrio = false; }, 60); } }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  el.addEventListener('click', (e) => { if (corrio) { e.stopPropagation(); e.preventDefault(); } }, true); el.addEventListener('wheel', (e) => { el[S] += e.deltaY + e.deltaX; }, { passive: true });
}
