import * as THREE from 'three';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), G = Math.PI / 180;
export const VISTAS = [{ nombre: 'Normal', k: 1 }, { nombre: 'Lejos', k: 2.3 }, { nombre: 'Panorámica', k: 6 }, { nombre: 'Cerca', k: 0.66 }];
export class Camara {
  constructor() { this.c = new THREE.PerspectiveCamera(30, 2, 5, 420000); this.vista = 0; this.sacudon = 0; this.lado = 1; this.d = 24; this.t = 0; this.zoom = 1; this.ox = 0; this.oy = 0; this.el = 5; this.adel = 0; this.talla = 1; }
  tamano(w, h) { this.c.aspect = w / h; this.c.fov = lim(30 * Math.sqrt(2.1 / this.c.aspect), 26, 44); this.c.updateProjectionMatrix(); }
  colocar(a, suelo, inmediato = false, dt = 1 / 60) {
    this.t += dt; if (this.fijo) return this.fija(a, suelo); if (this._f) { this._f = 0; this.tamano(this.c.aspect, 1); } const s = (k) => (inmediato ? 1 : 1 - Math.exp(-k * dt)), h = Math.max(0, a.altura - 1.6), v = a.va;
    const dir = Math.abs(a.vx) > 8 ? Math.sign(a.vx) : Math.cos(a.theta) >= 0 ? 1 : -1; this.lado += (dir - this.lado) * s(1.3);
    let d = (22 * this.talla + Math.min(60, v * 0.10) + Math.min(16, Math.abs(a.vy) * 0.2)) * VISTAS[this.vista].k * this.zoom;
    // Al aterrizar la cámara se abre para que se vea dónde está la pista. En vuelo rasante se queda cerca
    const fijo = a.d.trenFijo, baja = fijo ? a.va < (a.d.velocidades?.aproximacion || 30) * 1.25 && a.vy < -0.5 : a.tren > 0.5;
    if (h < 130) d = Math.max(d, Math.min(105, 72 * this.talla, 21 * this.talla + h * (baja ? 1.35 : a.vy < -6 ? 0.6 : 0.25)));
    this.d += (d - this.d) * s(1.1); d = this.d;
    const el = h < 6 ? 4.2 : lim(4.2 + h * 0.02, 4.2, 7.5); this.el += (el - this.el) * s(1);
    this.adel += (lim(a.vx * 0.05, -7, 7) / 7 - this.adel) * s(0.9);
    this.ox += (lim(a.ax || 0, -12, 12) * 0.07 - this.ox) * s(2.5); this.oy += (lim((a.ay || 0), -30, 45) * 0.022 - this.oy) * s(3);
    const yaw = this.lado * 15 * G, e = this.el * G, mx = a.x + (this.corre ?? this.adel * d * 0.17) - this.ox, my = a.y - d * 0.035 - this.oy;
    const p = this.c.position; p.set(mx + Math.sin(yaw) * Math.cos(e) * d, my + Math.sin(e) * d, Math.cos(yaw) * Math.cos(e) * d);
    const piso = Math.max(suelo(p.x), -9) + 1.7; if (p.y < piso) p.y = piso;
    this.sacudon *= Math.exp(-5 * dt); const q = this.sacudon + (this.vibra || 0), t = this.t * 38; p.x += Math.sin(t * 1.1) * q * 0.10; p.y += Math.sin(t * 1.37 + 1) * q * 0.13;
    this.c.lookAt(mx, my, 0); const n = lim(Math.min(d * 0.22, (p.y - Math.max(suelo(mx), suelo(p.x), -9)) * 1.6 + 1), 1.2, 40); if (Math.abs(this.c.near - n) > 0.3) { this.c.near = n; this.c.updateProjectionMatrix(); }
    this.c.updateMatrixWorld();
  }
  // Cámara plantada en un punto del mundo, o colgada del avión: repetición, fotos y escenas
  fija(a, suelo) {
    const f = this.fijo, c = this.c, p = c.position; this._f = 1; if (f.p) p.set(...f.p); else p.set(a.x + f.rel[0], a.y + f.rel[1], (a.z || 0) + f.rel[2]); const piso = Math.max(suelo(p.x), -9) + 1; if (p.y < piso) p.y = piso; if (f.fov && c.fov !== f.fov) { c.fov = f.fov; } const n = lim(Math.abs(p.z) * 0.1, 0.6, 8); c.near = n; c.updateProjectionMatrix(); this.d = Math.hypot(p.x - a.x, p.y - a.y, p.z); const m = f.mira || [a.x, a.y, a.z || 0]; c.lookAt(...m); c.updateMatrixWorld();
  }
}
