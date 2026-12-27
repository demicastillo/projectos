// Pulgares y teclado → mandos del avión. Los dos pulgares se apoyan donde quieran: el izquierdo maneja el motor, el derecho la nariz.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), $ = (s) => document.querySelector(s);
const EMER = 0.09, VIAJE = 62; // porción de arriba: potencia de emergencia; recorrido del pulgar derecho

export class Controles {
  constructor(raiz, accion) {
    this.raiz = raiz; this.accion = accion; this.girado = false; this.gases = 0; this.emergencia = false; this.cabeceo = 0; this.freno = false; this.invertida = false; this.teclas = new Set(); this.tactil = 0; this.activo = false; this.usoG = this.usoP = 0;
    this.zG = $('#z-gases'); this.zP = $('#z-palanca'); this.elG = $('#gases'); this.llenoG = $('#gases .lleno'); this.nG = $('#n-gases'); this.manija = $('#gases .perilla'); this.elP = $('#palanca'); this.bolaP = $('#palanca .perilla'); this.riel = $('#palanca .riel'); this.aro = $('#aro'); this.bola = $('#aro i'); this.alto = 0;
    this.zona(this.zG, (p, ini) => { if (ini) { this.g0 = { y: p.y, v: this.posG() }; this.elG.classList.add('viva'); } this.usoG = performance.now(); this.ponerPos(this.g0.v - (p.y - this.g0.y) / this.largo()); }, () => this.elG.classList.remove('viva'));
    this.zona(this.zP, (p, ini) => { if (ini) { this.p0 = p.y; this.aro.style.transform = `translate(${p.x.toFixed(0)}px,${p.y.toFixed(0)}px)`; this.aro.classList.add('viva'); } this.usoP = performance.now(); const c = lim((p.y - this.p0) / VIAJE, -1, 1); this.tactil = Math.abs(c) < 0.05 ? 0 : (c - Math.sign(c) * 0.05) / 0.95; this.bola.style.transform = `translateY(${(c * VIAJE * 0.62).toFixed(1)}px)`; this.vP(c); }, () => { this.vP(0); this.tactil = 0; this.aro.classList.remove('viva'); });
    const tocar = this.tocar = (id, f, soltar) => { const b = typeof id === 'string' ? $(id) : id; let ya = 0; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (soltar) try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ } ya = performance.now(); f(e); }); b.addEventListener('click', (e) => { if (performance.now() - ya > 700 && e.detail === 0) f(e); }); if (soltar) for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, soltar); };
    tocar('#b-tren', () => accion('tren')); tocar('#b-tonel', () => accion('tonel')); tocar('#b-vuelta', () => accion('vuelta')); tocar('#b-camara', () => accion('camara')); tocar('#b-pausa', () => accion('pausa'));
    tocar('#b-freno', () => { this.freno = true; }, () => { this.freno = false; });
    for (const b of document.querySelectorAll('#b-flaps button')) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); accion('flaps', +b.dataset.f); }); b.addEventListener('click', (e) => { if (e.detail === 0) accion('flaps', +b.dataset.f); }); }
    addEventListener('keydown', (e) => { if (!this.activo && e.code !== 'KeyP' && e.code !== 'Escape') return; if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } const k = e.code; this.teclas.add(k); const m = { KeyG: ['tren'], KeyF: ['flaps', 'mas'], KeyV: ['flaps', 'menos'], KeyR: ['tonel'], KeyT: ['vuelta'], KeyX: ['accion', 0], KeyZ: ['accion', 1], KeyQ: ['accion', 2], KeyC: ['camara'], KeyP: ['pausa'], Escape: ['pausa'], KeyM: ['medidor'] }[k]; if (m) accion(...m); if (/Arrow|Space/.test(k)) e.preventDefault(); });
    addEventListener('keyup', (e) => { this.teclas.delete(e.code); const i = { KeyX: 0, KeyZ: 1, KeyQ: 2 }[e.code]; if (i !== undefined) this.ac?.[i]?.f(false); }); addEventListener('blur', () => { this.teclas.clear(); this.tactil = 0; this.freno = false; });
    for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }
  local(e) { return this.girado ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
  zona(el, mover, soltar) { let id = null; el.addEventListener('pointerdown', (e) => { if (id !== null || !this.activo) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* sin captura */ } e.preventDefault(); mover(this.local(e), true); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mover(this.local(e), false); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; soltar?.(); } }); }
  vP(c) { this.bolaP.style.transform = c ? `translateY(${(c * ((this.riel.offsetHeight || 150) / 2 - 24)).toFixed(1)}px)` : 'none'; }
  // Botones propios de cada misión: cañón, soltar carga, misil. f(true) al apretar y f(false) al soltar
  ponerAcciones(L) { const c = $('#acciones'); c.replaceChildren(...L.map((x) => { const b = document.createElement('button'); b.id = 'ac-' + x.id; b.innerHTML = `${x.n}<small></small>`; b.setAttribute('aria-label', x.n); this.tocar(b, () => { if (this.activo) x.f(true); }, () => x.f(false)); return b; })); this.ac = L; }
  largo() { return lim(this.raiz.offsetHeight * 0.46, 130, 230); }
  posG() { return this.emergencia ? 1 : this.gases * (1 - EMER); }
  ponerPos(p) { p = lim(p, 0, 1); const antes = this.emergencia; this.emergencia = p > 1 - EMER * 0.45; this.gases = this.emergencia ? 1 : lim(p / (1 - EMER), 0, 1); if (antes !== this.emergencia) navigator.vibrate?.(15); }
  poner(v, em = false) { this.gases = v; this.emergencia = em; if (this.g0) this.g0.v = this.posG(); }
  // Devuelve el cabeceo pedido (+ = nariz arriba)
  leer(dt) {
    const T = this.teclas, sg = this.invertida ? -1 : 1;
    if (T.has('KeyW') || T.has('ShiftLeft')) this.ponerPos(this.posG() + dt * 0.7); if (T.has('KeyS') || T.has('ControlLeft')) this.ponerPos(this.posG() - dt * 0.7);
    const tec = (T.has('ArrowDown') ? 1 : 0) - (T.has('ArrowUp') ? 1 : 0); const meta = this.tactil || tec * 0.75, k = tec && !this.tactil ? 4 : 22; this.crudo = (this.crudo || 0) + (meta - (this.crudo || 0)) * Math.min(1, dt * k); if (Math.abs(this.crudo) < 0.004) this.crudo = 0;
    this.cabeceo = this.crudo * sg; return this.cabeceo;
  }
  get tocaPalanca() { return Math.abs(this.tactil) > 0.12 || this.teclas.has('ArrowDown') || this.teclas.has('ArrowUp'); }
  get frenando() { return this.freno || this.teclas.has('Space') || this.teclas.has('KeyB'); }
  pintar() {
    const p = this.posG(), clave = p.toFixed(3); if (clave !== this._cG) { this._cG = clave; this.llenoG.style.transform = `scaleY(${clave})`; this.nG.textContent = this.emergencia ? 'Máx' : Math.round(this.gases * 100); this.manija.style.transform = `translateY(${((1 - p) * this.elG.offsetHeight).toFixed(1)}px)`; this.elG.classList.toggle('fuego', this.emergencia); this.zG.setAttribute('aria-valuenow', Math.round(this.gases * 100)); }
    const c = Math.round(this.cabeceo * 100); if (c !== this._cP) { this._cP = c; if (this.teclas.size && !this.tactil) this.vP(this.crudo); this.zP.setAttribute('aria-valuenow', c); }
  }
}
