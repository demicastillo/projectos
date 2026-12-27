// Pulgares y teclado → mandos del avión.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), $ = (s) => document.querySelector(s);
const EMER = 0.09; // porción de arriba del recorrido: potencia de emergencia

export class Controles {
  constructor(raiz, accion) {
    this.raiz = raiz; this.accion = accion; this.girado = false; this.gases = 0; this.emergencia = false; this.cabeceo = 0; this.freno = false; this.invertida = false; this.teclas = new Set(); this.tactil = 0; this.activo = false;
    this.elG = $('#gases'); this.elP = $('#palanca'); this.perG = this.elG.querySelector('.perilla'); this.llenoG = this.elG.querySelector('.lleno'); this.nG = $('#n-gases'); this.perP = this.elP.querySelector('.perilla');
    this.zona(this.elG, (p, ini) => { if (ini) { this.g0 = { y: p.y, v: this.posG() }; const r = this.recorrido(), yPer = r.y0 + (1 - this.g0.v) * r.h; if (Math.abs(p.y - yPer) > 42) this.g0.v = lim(1 - (p.y - r.y0) / r.h, 0, 1); } this.ponerPos(this.g0.v - (p.y - this.g0.y) / this.recorrido().h); });
    this.zona(this.elP, (p, ini) => { if (ini) this.p0 = p.y; const c = lim((p.y - this.p0) / 66, -1, 1); this.tactil = Math.abs(c) < 0.05 ? 0 : (c - Math.sign(c) * 0.05) / 0.95; }, () => { this.tactil = 0; });
    const tocar = (id, f, soltar) => { const b = $(id); let ya = 0; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (soltar) b.setPointerCapture(e.pointerId); ya = performance.now(); f(e); }); b.addEventListener('click', (e) => { if (performance.now() - ya > 700 && e.detail === 0) f(e); }); if (soltar) for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, soltar); };
    tocar('#b-tren', () => accion('tren')); tocar('#b-tonel', () => accion('tonel')); tocar('#b-vuelta', () => accion('vuelta')); tocar('#b-camara', () => accion('camara')); tocar('#b-pausa', () => accion('pausa'));
    tocar('#b-freno', () => { this.freno = true; }, () => { this.freno = false; });
    for (const b of document.querySelectorAll('#b-flaps button')) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); accion('flaps', +b.dataset.f); }); b.addEventListener('click', (e) => { if (e.detail === 0) accion('flaps', +b.dataset.f); }); }
    addEventListener('keydown', (e) => { if (!this.activo && e.code !== 'KeyP' && e.code !== 'Escape') return; if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } const k = e.code; this.teclas.add(k); const m = { KeyG: ['tren'], KeyF: ['flaps', 'mas'], KeyV: ['flaps', 'menos'], KeyR: ['tonel'], KeyT: ['vuelta'], KeyC: ['camara'], KeyP: ['pausa'], Escape: ['pausa'], KeyM: ['medidor'] }[k]; if (m) accion(...m); if (/Arrow|Space/.test(k)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => { this.teclas.clear(); this.tactil = 0; this.freno = false; });
    for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.opciones,.hoja')) e.preventDefault(); }, { passive: false });
  }
  local(e) { return this.girado ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
  zona(el, mover, soltar) { let id = null; el.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} e.preventDefault(); mover(this.local(e), true); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mover(this.local(e), false); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; soltar?.(); } }); }
  recorrido() { const h = this.elG.offsetHeight - 74; return { y0: this.raiz.offsetHeight - this.elG.offsetHeight + 22, h }; }
  posG() { return this.emergencia ? 1 : this.gases * (1 - EMER); }
  ponerPos(p) { p = lim(p, 0, 1); const antes = this.emergencia; this.emergencia = p > 1 - EMER * 0.45; this.gases = this.emergencia ? 1 : lim(p / (1 - EMER), 0, 1); if (antes !== this.emergencia) navigator.vibrate?.(15); }
  poner(v, em = false) { this.gases = v; this.emergencia = em; }
  // Devuelve el cabeceo pedido (+ = nariz arriba)
  leer(dt) {
    const T = this.teclas, sg = this.invertida ? -1 : 1;
    if (T.has('KeyW') || T.has('ShiftLeft')) this.ponerPos(this.posG() + dt * 0.7); if (T.has('KeyS') || T.has('ControlLeft')) this.ponerPos(this.posG() - dt * 0.7);
    const tec = (T.has('ArrowDown') ? 1 : 0) - (T.has('ArrowUp') ? 1 : 0); let meta = this.tactil || tec * 0.75; const k = tec && !this.tactil ? 4 : 22; this.crudo = (this.crudo || 0) + (meta - (this.crudo || 0)) * Math.min(1, dt * k); if (Math.abs(this.crudo) < 0.004) this.crudo = 0;
    this.cabeceo = this.crudo * sg; return this.cabeceo;
  }
  get tocaPalanca() { return Math.abs(this.tactil) > 0.12 || this.teclas.has('ArrowDown') || this.teclas.has('ArrowUp'); }
  get frenando() { return this.freno || this.teclas.has('Space') || this.teclas.has('KeyB'); }
  pintar() {
    const p = this.posG(), h = this.recorrido().h, clave = `${p.toFixed(3)}|${h}`; if (clave !== this._cG) { this._cG = clave; this.perG.style.transform = `translateY(${((1 - p) * h).toFixed(1)}px)`; this.llenoG.style.transform = `scaleY(${p.toFixed(3)})`; this.nG.textContent = this.emergencia ? 'Máx' : Math.round(this.gases * 100); this.elG.classList.toggle('fuego', this.emergencia); this.elG.setAttribute('aria-valuenow', Math.round(this.gases * 100)); }
    const c = (this.crudo || 0).toFixed(2); if (c !== this._cP) { this._cP = c; this.perP.style.transform = `translateY(${(c * 62).toFixed(1)}px)`; this.elP.setAttribute('aria-valuenow', Math.round(this.cabeceo * 100)); }
  }
}
