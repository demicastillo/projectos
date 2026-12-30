// Pulgares y teclado. El derecho apunta: el avión va hacia donde se empuja la palanca. El izquierdo lleva el motor.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), $ = (s) => document.querySelector(s);
const EMER = 0.08, RADIO = 56; // tope de arriba del motor: potencia de emergencia; recorrido de la palanca en píxeles
const ya = () => performance.now();

export class Mando {
  constructor(raiz, accion) {
    this.raiz = raiz; this.accion = accion; this.girado = false; this.activo = false; this.clasica = false; this.gases = 0; this.emergencia = false; this.freno = false;
    this.v = { x: 0, y: 0 }; this.dedo = null; this.T = new Set(); this.usoG = this.usoP = -1e9; this.ac = [];
    this.zG = $('#z-motor'); this.zP = $('#z-palanca'); this.palanca = $('#palanca'); this.bola = $('#palanca i'); this.elG = $('#motor');
    this.zona(this.zG, (p, ini) => { if (ini) { this.g0 = { y: p.y, v: this.posG() }; this.elG.classList.add('viva'); } this.usoG = ya(); this.ponerPos(this.g0.v - (p.y - this.g0.y) / this.largo()); }, () => { this.elG.classList.remove('viva'); if (this.emergencia) this.emergencia = false; }); // la emergencia dura lo que dura el dedo arriba
    this.zona(this.zP, (p, ini) => {
      if (ini) { const W = raiz.offsetWidth, H = raiz.offsetHeight; this.c0 = { x: lim(p.x, W * 0.55, W - RADIO - 14), y: lim(p.y, RADIO + 60, H - RADIO - 12) }; this.palanca.classList.add('viva'); this.palanca.style.transform = `translate(${this.c0.x.toFixed(0)}px,${this.c0.y.toFixed(0)}px)`; }
      this.usoP = ya(); let x = (p.x - this.c0.x) / RADIO, y = -(p.y - this.c0.y) / RADIO; const m = Math.hypot(x, y); if (m > 1) { const k = RADIO * (m - 1); if (m > 1.35 && !ini) { this.c0.x += x / m * k * 0.25; this.c0.y -= y / m * k * 0.25; this.c0.x = lim(this.c0.x, W2(raiz), raiz.offsetWidth - RADIO * 0.6); this.c0.y = lim(this.c0.y, RADIO, raiz.offsetHeight - RADIO * 0.6); this.palanca.style.transform = `translate(${this.c0.x.toFixed(0)}px,${this.c0.y.toFixed(0)}px)`; } x /= m; y /= m; }
      this.dedo = { x, y };
    }, () => { this.dedo = null; this.palanca.classList.remove('viva'); this.enCasa(); });
    for (const [id, q] of [['#b-tren', 'tren'], ['#b-flaps', 'flaps'], ['#b-tonel', 'tonel'], ['#b-virar', 'virar'], ['#b-camara', 'camara'], ['#b-pausa', 'pausa'], ['#b-apuro', 'apuro']]) this.tocar($(id), () => accion(q, q === 'flaps' ? 'sigue' : undefined));
    this.tocar($('#b-freno'), () => { this.freno = true; }, () => { this.freno = false; });
    const TEC = { KeyG: ['tren'], KeyF: ['flaps', 'mas'], KeyV: ['flaps', 'menos'], KeyR: ['tonel'], KeyE: ['virar'], KeyC: ['camara'], KeyP: ['pausa'], Escape: ['pausa'], KeyM: ['medidor'], KeyT: ['apuro'] }, AC = { KeyX: 0, KeyZ: 1, KeyQ: 2, Enter: 0 };
    addEventListener('keydown', (e) => { if (!this.activo && e.code !== 'KeyP' && e.code !== 'Escape') return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.T.add(e.code); if (TEC[e.code]) accion(...TEC[e.code]); if (AC[e.code] !== undefined) this.ac[AC[e.code]]?.f(true); });
    addEventListener('keyup', (e) => { this.T.delete(e.code); if (AC[e.code] !== undefined) this.ac[AC[e.code]]?.f(false); }); addEventListener('blur', () => this.soltar());
    for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.desliza')) e.preventDefault(); }, { passive: false });
  }
  soltar() { this.T.clear(); this.dedo = null; this.freno = false; this.v.x = this.v.y = 0; this.palanca.classList.remove('viva'); for (const a of this.ac) a.f(false); }
  enCasa() { const W = this.raiz.offsetWidth, H = this.raiz.offsetHeight; this.palanca.style.transform = `translate(${W - 98}px,${H - 92}px)`; }
  // El juego se gira solo si el teléfono está parado: los toques llegan en coordenadas de la pantalla y se traducen
  local(e) { return this.girado ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
  zona(el, mover, soltar) {
    let id = null; const fin = (e) => { if (e.pointerId === id) { id = null; soltar?.(); } };
    el.addEventListener('pointerdown', (e) => { if (id !== null || !this.activo) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* sin captura */ } e.preventDefault(); mover(this.local(e), true); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mover(this.local(e), false); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, fin);
  }
  tocar(b, f, soltar) {
    let t = -1e9; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); t = ya(); b.classList.add('apretado'); if (soltar) try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ } f(e); });
    b.addEventListener('click', (e) => { if (e.detail === 0 && ya() - t > 700) { f(e); soltar && setTimeout(soltar, 120); } }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(q, () => { b.classList.remove('apretado'); if (q !== 'pointerleave') soltar?.(); });
  }
  // Botones de la misión: el primero es el grande. f(true) al apretar, f(false) al soltar
  ponerAcciones(L) { for (const a of this.ac) a.f(false); const c = $('#acciones'); c.replaceChildren(...L.map((x, i) => { const b = document.createElement('button'); b.id = 'ac-' + x.id; b.className = i ? '' : 'grande'; b.innerHTML = `<b>${x.n}</b><small></small>`; this.tocar(b, () => { if (this.activo) { navigator.vibrate?.(8); x.f(true); } }, () => x.f(false)); return b; })); this.ac = L; }
  largo() { return lim(this.raiz.offsetHeight * 0.5, 140, 240); }
  posG() { return this.emergencia ? 1 : this.gases * (1 - EMER); }
  ponerPos(p) { p = lim(p, 0, 1); const antes = this.emergencia; this.emergencia = this.hayEmer !== false && p > 1 - EMER * 0.5; this.gases = this.emergencia ? 1 : lim(p / (1 - EMER), 0, 1); if (antes !== this.emergencia) navigator.vibrate?.(15); }
  poner(v, em = false) { this.gases = v; this.emergencia = em; if (this.g0) this.g0.v = this.posG(); }
  leer(dt) {
    const T = this.T, k = (a, b) => (T.has(a) ? 1 : 0) - (T.has(b) ? 1 : 0), G = k('KeyW', 'KeyS') || k('ShiftLeft', 'ControlLeft'); if (G) { this.ponerPos(this.posG() + G * dt * 0.7); this.usoG = ya(); }
    let x = k('ArrowRight', 'ArrowLeft'), y = k('ArrowUp', 'ArrowDown'); if (x && y) { x *= 0.707; y *= 0.707; } if (x || y) this.usoP = ya(); const m = this.dedo || { x: x * 0.95, y: y * 0.95 }, q = Math.min(1, dt * (this.dedo ? 26 : 9)); this.v.x += (m.x - this.v.x) * q; this.v.y += (m.y - this.v.y) * q; if (!m.x && !m.y && Math.hypot(this.v.x, this.v.y) < 0.02) this.v.x = this.v.y = 0; return this.v;
  }
  get fuerza() { return Math.hypot(this.v.x, this.v.y); }
  get frenando() { return this.freno || this.T.has('Space') || this.T.has('KeyB'); }
  pintar() { const { x, y } = this.dedo || this.v, c = `${x.toFixed(2)},${y.toFixed(2)}`; if (c !== this._c) { this._c = c; this.bola.style.transform = `translate(${(x * RADIO).toFixed(1)}px,${(-y * RADIO).toFixed(1)}px)`; } const p = this.posG().toFixed(3); if (p !== this._p) { this._p = p; this.elG.style.setProperty('--p', p); this.elG.classList.toggle('fuego', this.emergencia); this.elG.querySelector('b').textContent = this.emergencia ? 'MÁX' : Math.round(this.gases * 100); this.zG.setAttribute('aria-valuenow', Math.round(this.gases * 100)); } }
}
const W2 = (r) => r.offsetWidth * 0.5;
