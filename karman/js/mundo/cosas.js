// Lo que las misiones ponen en el mundo: globos, blancos, fuego, cajas, gente, balas, misiles y bombas.
import * as THREE from 'three';
import { U, conAire } from './cielo.js';
import { suelo, altura } from './relieve.js';
import { pinta, unirColor } from './aeropuerto.js';
import { caja, tubo } from '../modelos/formas.js';
import { BARCOS } from './barcos.js';
const cil = (r, R, h, n, x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(r, R, h, n); g.translate(x, y, z); return g; }, esf = (r, x = 0, y = 0, z = 0, a = 14, b = 10) => { const g = new THREE.SphereGeometry(r, a, b); g.translate(x, y, z); return g; };
const elipse = (r, sy, x, y, z) => new THREE.SphereGeometry(r, 9, 7).scale(1, sy, 1).translate(x, y, z);
const persona = (x, ropa, brazo = 0) => { const B = (s, up) => { const c = up ? [x + s * .36, 1.55, .04] : [x + s * .25, 1.08, .03], m = up ? [x + s * .4, 1.95, .08] : [x + s * .27, .82, .1]; return [pinta(tubo([x + s * .18, 1.38, 0], c, .058, .05, 6), ropa), pinta(tubo(c, m, .05, .04, 6), ropa), pinta(elipse(.05, 1.2, ...m), 0xc08a68)]; };
  return [-1, 1].flatMap((s) => [pinta(tubo([x + s * .11, .04, 0], [x + s * .08, .9, 0], .065, .1, 7), 0x2f3338), pinta(caja(x + s * .11, .04, .05, .1, .08, .25), 0x1c1712)]).concat([pinta(tubo([x, .84, 0], [x, 1.38, 0], .15, .185, 9), ropa), pinta(elipse(.19, .55, x, 1.39, 0), ropa), pinta(elipse(.11, 1.18, x, 1.65, .01), 0xc08a68), pinta(elipse(.12, .8, x, 1.71, -.015), 0x2a1d14), ...B(-1, brazo), ...B(1, brazo)]); };

// Cada forma devuelve geometría con color por vértice. Unidades en metros, apoyada en y = 0 salvo lo que vuela
const FORMAS = {
  ...BARCOS,
  globo: () => { const L = []; for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(4.2, 4, 18, i * Math.PI / 4, Math.PI / 4); g.scale(1, 1.12, 1); L.push(pinta(g, i % 2 ? 0xe9e2cf : 0xb3200e)); } const p = pinta(cil(.9, .5, 1.2, 10, 0, -5.1, 0), 0xb3200e); L.push(p); return L; },
  mastil: () => { const L = []; for (let i = 0; i < 6; i++) L.push(pinta(cil(.28, .28, 2.5, 8, 0, 1.25 + i * 2.5, 0), i % 2 ? 0xe9e2cf : 0xb3200e)); L.push(pinta(caja(1.6, 14.2, 0, 3, 1.5, .05), 0xf0b23a)); return L; },
  blanco: () => { const L = []; for (const [r, c] of [[26, 0xeee8d8], [18, 0xb3200e], [10, 0xeee8d8], [4, 0xb3200e]]) { const g = new THREE.CylinderGeometry(r, r, .12, 40); g.translate(0, .1 + (26 - r) * .012, 0); L.push(pinta(g, c, .1)); } return L; },
  lona: () => [pinta(caja(0, .12, 0, 26, .1, 4), 0xeee8d8, .1), pinta(caja(0, .13, 0, 4, .1, 26), 0xeee8d8, .1)],
  cajon: () => [pinta(caja(0, 0, 0, 1.2, .9, .9), 0x8a6638), ...[-.45, .45].map((y) => pinta(caja(0, y * .85, 0, 1.24, .1, .94), 0x5d4224)), pinta(caja(0, 0, .47, .5, .3, .02), 0xb3200e)],
  saca: () => [pinta((() => { const g = esf(.5, 0, 0, 0, 10, 8); g.scale(.8, 1.2, .7); return g; })(), 0x9c8f6a), pinta(cil(.2, .3, .3, 8, 0, .68, 0), 0x7d714f)],
  paracaidas: () => { const L = [], n = 12; for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(3.4, 3, 6, i * Math.PI * 2 / n, Math.PI * 2 / n, 0, Math.PI * .42); g.scale(1, .72, 1); g.translate(0, 3.8, 0); L.push(pinta(g, i % 2 ? 0xefe7d2 : 0xd98a2b)); } for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L.push(pinta(tubo([0, .4, 0], [Math.cos(a) * 3.25, 4.35, Math.sin(a) * 3.25], .02, .02, 3), 0xd8d2c0)); } return L; },
  gente: () => [...persona(0, 0xb3200e, 1), ...persona(1.1, 0x3e5a72)],
  persona: () => persona(0, 0x6b5a3a, 1),
  rancho: () => [pinta(caja(0, 1.5, 0, 9, 3, 6), 0xd8cfb8), pinta((() => { const g = new THREE.CylinderGeometry(4.2, 4.2, 10, 3); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); g.scale(1, .5, 1); g.translate(0, 4, 0); return g; })(), 0x8a3a22), pinta(caja(-2, 1.7, 3.03, 1.2, 1.1, .06), 0x24343a), pinta(caja(1.6, 1.1, 3.03, 1, 2.1, .06), 0x54331f), pinta(tubo([3, 3.5, -1], [3, 5.8, -1], .25, .22, 6), 0x7a7368)],
  camion: () => [pinta(caja(-1, 1.5, 0, 4.4, 1.2, 2.1), 0x4a4a2e), pinta(caja(2, 1.55, 0, 1.6, 1.7, 2), 0x4a4a2e), pinta(caja(3.1, 1.15, 0, 1, .9, 1.8), 0x4a4a2e), pinta(caja(2.2, 2, 0, 1.2, .6, 2.04), 0x22333a), ...[-2.2, -1, 2.7].flatMap((x) => [-1, 1].map((z) => { const w = new THREE.CylinderGeometry(.5, .5, .3, 12); w.rotateX(Math.PI / 2); w.translate(x, .5, z); return pinta(w, 0x17171a); }))],
  auto: () => [pinta(caja(0, .75, 0, 4.1, .65, 1.65), 0x3b5a6a), pinta(caja(-.2, 1.3, 0, 2, .6, 1.5), 0x2c4450), ...[-1.3, 1.3].flatMap((x) => [-.75, .75].map((z) => { const w = new THREE.CylinderGeometry(.34, .34, .2, 12); w.rotateX(Math.PI / 2); w.translate(x, .34, z); return pinta(w, 0x17171a); }))],
  tren: () => { const L = [pinta((() => { const g = cil(1.1, 1.1, 7, 14); g.rotateZ(Math.PI / 2); g.translate(3, 2.2, 0); return g; })(), 0x1c1d1f), pinta(caja(-1.4, 2.4, 0, 2.4, 2.8, 2.4), 0x1c1d1f), pinta(cil(.3, .22, 1.2, 8, 5.6, 3.8, 0), 0x1c1d1f)]; for (let i = 0; i < 4; i++) L.push(pinta(caja(-8 - i * 9, 1.9, 0, 8, 2.2, 2.5), i % 2 ? 0x5d3420 : 0x4a4d42)); return L; },
  bote: () => { const g = new THREE.CylinderGeometry(1, .5, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(4.5, 1, 1.5); g.translate(0, .3, 0); return [pinta(g, 0xd8d2c0), pinta(caja(-.6, 1.4, 0, 2, 1.3, 1.4), 0x3e5a72), pinta(tubo([1, .8, 0], [1, 4.4, 0], .06, .04, 5), 0x7a5a36)]; },
  balsa: () => { const g = new THREE.TorusGeometry(1.3, .35, 8, 16); g.rotateX(Math.PI / 2); g.translate(0, .2, 0); return [pinta(g, 0xe0a020), ...persona(-.3, 0xb3200e, 1).map((q) => { q.scale(1, .7, 1); return q; }), ...persona(.5, 0x3e5a72).map((q) => { q.scale(1, .6, 1); return q; })]; },
  tanque: () => { const g = cil(.9, .9, 5.4, 18); g.rotateZ(Math.PI / 2); const a = esf(.9, 0, 0, 0); a.scale(.7, 1, 1); const b = a.clone(); a.translate(2.7, 0, 0); b.translate(-2.7, 0, 0); return [pinta(g, 0xb9bcba), pinta(a, 0xb3200e), pinta(b, 0xb9bcba)]; },
  bomba: () => { const g = cil(.75, .75, 2.2, 18); g.rotateZ(Math.PI / 2); const n = esf(.75); n.scale(1.1, 1, 1); n.translate(1.1, 0, 0); const c = cil(.4, .75, 1.3, 18); c.rotateZ(Math.PI / 2); c.translate(-1.7, 0, 0); return [pinta(g, 0x4b5238), pinta(n, 0x4b5238), pinta(c, 0x4b5238), pinta(caja(-2.4, 0, 0, .9, 1.6, .05), 0x4b5238), pinta(caja(-2.4, 0, 0, .9, .05, 1.6), 0x4b5238), pinta((() => { const q = cil(.76, .76, .18, 18); q.rotateZ(Math.PI / 2); q.translate(.6, 0, 0); return q; })(), 0xf0b23a)]; },
  misil: () => { const g = cil(.065, .065, 2.6, 10); g.rotateZ(Math.PI / 2); const n = new THREE.ConeGeometry(.065, .3, 10); n.rotateZ(-Math.PI / 2); n.translate(1.45, 0, 0); return [pinta(g, 0xe6e2d6), pinta(n, 0x222222), pinta(caja(-1.1, 0, 0, .4, .6, .02), 0xb3200e), pinta(caja(-1.1, 0, 0, .4, .02, .6), 0xb3200e), pinta(caja(.9, 0, 0, .2, .4, .02), 0xb3200e)]; },
  silueta: () => [pinta(caja(0, 1.6, 0, 5, 3.2, 4), 0xcfc6ae), pinta(caja(0, 3.3, 0, 5.4, .3, 4.4), 0x7a3a24), ...persona(3.6, 0xbfb59a)],
  antena: () => { const L = []; for (let y = 0; y < 30; y += 2.5) for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) { const k = 1 - y / 34, m = 1 - (y + 2.5) / 34; L.push(pinta(tubo([a * k, y, b * k], [a * m, y + 2.5, b * m], .05, .05, 4), (y / 2.5) % 4 < 2 ? 0xb3200e : 0xe9e2cf)); } for (let i = 0; i < 5; i++) L.push(pinta(caja(0, 29 - i * 1.4, 0, 6 - i * .7, .06, .06), 0xb8bab6)); return L; },
  vaca: () => [pinta((() => { const g = esf(.55, 0, 1, 0); g.scale(1.5, .85, .8); return g; })(), 0x6a3a20), pinta(esf(.28, .95, 1.25, 0), 0xe6dcc8), ...[-.5, .5].flatMap((x) => [-.2, .2].map((z) => pinta(tubo([x, 0, z], [x, .8, z], .07, .1, 5), 0x6a3a20)))],
};
const GEO = {};

export class Cosas {
  constructor(escena, part, tex) {
    this.s = escena; this.part = part; this.L = []; this.balas = []; this.enPiso = []; this.t = 0;
    this.mat = conAire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide })); this.matVuela = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide, fog: false });
    const N = this.nB = 260, g = new THREE.BufferGeometry(); this.pB = new Float32Array(N * 6); this.cB = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(this.pB, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.cB, 3)); this.gB = g;
    this.trazas = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.trazas.frustumCulled = false; this.trazas.renderOrder = 6; escena.add(this.trazas); g.setDrawRange(0, 0);
  }
  // Pone algo en el mundo. y sin decir: apoyado en el piso
  poner(tipo, x, y = null, z = 0, op = {}) {
    GEO[tipo] ??= unirColor(FORMAS[tipo]()); const o = new THREE.Mesh(GEO[tipo], op.vuela ? this.matVuela : this.mat), c = { tipo, x, y: y ?? altura(x, z, 6), z, o, vx: 0, vy: 0, giro: op.giro || 0, ...op }; o.position.set(x, c.y, z); if (op.escala) o.scale.setScalar(op.escala); if (op.rotY) o.rotation.y = op.rotY; o.castShadow = !!op.sombra; o.receiveShadow = false; this.s.add(o); this.L.push(c); return c;
  }
  sacar(c) { if (!c || c.muerto) return; c.muerto = true; this.s.remove(c.o); if (c.cable) this.s.remove(c.cable); const i = this.L.indexOf(c); if (i >= 0) this.L.splice(i, 1); }
  // Una franja que cruza el campo pegada al relieve: un río, una vía, una ruta
  franja(x, ancho, color, { sesgo = .12, curva = 14, z0 = 90, z1 = -900, alto = .35 } = {}) {
    const n = 90, P = [], I = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, c = x + z * sesgo + Math.sin(z * .013 + x) * curva; for (const l of [-1, -.33, .33, 1]) { const px = c + l * ancho / 2; P.push(px - x, altura(px, z, 6) + alto, z); } if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = i * 4 + k; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); pinta(g, color); const o = new THREE.Mesh(g, this.mat); o.frustumCulled = false; const c = { tipo: 'franja', x, y: 0, z: 0, o }; this.s.add(o); this.L.push(c); return c;
  }
  // Globo cautivo con su cable: las puertas de las carreras
  puerta(x, y0, y1) { const g = this.poner('globo', x, y1 + 5.5, 0), h = Math.max(suelo(x), -9), c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 5), this.mat); if (!c.geometry.attributes.color) pinta(c.geometry, 0x2b2a26); c.position.set(x, (h + y1) / 2, 0); c.scale.y = y1 - h; c.visible = y0 - h < 3; this.s.add(c); g.cable = c; g.y0 = y0; g.y1 = y1; if (y0 - h > 3) { g.abajo = this.poner('globo', x, y0 - 5.5, 0); } return g; }
  fuego(x, z = -14, fuerza = 1) { return this.L.push({ tipo: 'fuego', x, y: altura(x, z, 6), z, f: fuerza, t: 0, o: null }) && this.L.at(-1); }
  humo(x, z = -10, tipo = 'gris') { const c = { tipo: 'humo', x, y: altura(x, z, 6), z, h: tipo, t: 0, o: null }; this.L.push(c); return c; }
  bala(x, y, vx, vy, op = {}) { if (this.balas.length < this.nB) this.balas.push({ x, y, vx, vy, t: 0, k: op.k ?? .00115, de: op.de, dano: op.dano ?? 1, color: op.color || [6, 3.2, .8], z: op.z || 0 }); }
  actualizar(dt, t, a, cam, viento) {
    this.t += dt; const r = Math.random, P = this.part;
    for (const c of this.L) {
      if (c.o) { if (c.paso) c.paso(c, dt); if (c.tipo === 'globo') { c.o.position.set(c.x + Math.sin(t * .7 + c.x) * .5 + viento * .12, c.y + Math.sin(t * .9 + c.x) * .3, c.z); c.o.rotation.y += dt * .15; } else { c.o.position.set(c.x, c.y, c.z); if (c.giro !== undefined && c.tipo !== 'gente') c.o.rotation.z = c.giro; } const s = Math.abs(c.x - a.x) < 16000; if (c.o.visible !== s && !c.oculto) c.o.visible = s; if (c.oculto) c.o.visible = false; if (c.cable) c.cable.visible = s && c.y0 - Math.max(suelo(c.x), -9) < 3; if (c.tipo === 'gente' && r() < dt * 2) c.o.rotation.y = Math.sin(t * 3) * .4; }
      else if (Math.abs(c.x - cam.position.x) < 2600) { c.t -= dt; if (c.t < 0) { if (c.tipo === 'fuego') { c.t = .07 / Math.max(.3, c.f); const w = 5 * c.f; P.echar('fuego', c.x + (r() - .5) * w * 2, c.y + r(), c.z + (r() - .5) * 8, viento * .2, 2, 0, 1.2 + c.f * 1.6 * r()); if (r() < .5) P.echar('negro', c.x + (r() - .5) * w, c.y + 3, c.z, viento * .4, 4, 0, 1 + c.f * 1.3); } else { c.t = .16; P.echar(c.h, c.x, c.y + .4, c.z, viento * .3, 2.5, 0, .7); } } }
    }
    let n = 0; const p = this.pB, q = this.cB;
    this.enPiso = []; this.balas = this.balas.filter((b) => { b.t += dt; const v = Math.hypot(b.vx, b.vy), k = Math.exp(-b.k * v * dt); b.vx *= k; b.vy = b.vy * k - 9.8 * dt; b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; const h = Math.max(-9, suelo(b.x)); if (b.y < h) { this.enPiso.push(b); if (Math.abs(b.x - a.x) < 900) P.echar(h <= -8.9 ? 'agua' : 'tierra', b.x, h + .1, b.z, 0, 4, 0, .5); return false; } if (b.t > 3.2 || b.fin) return false; const L = 9 / Math.max(60, v), i = n * 6; p[i] = b.x; p[i + 1] = b.y; p[i + 2] = b.z; p[i + 3] = b.x - b.vx * L; p[i + 4] = b.y - b.vy * L; p[i + 5] = b.z; const f = 1 - b.t / 3.4; for (let j = 0; j < 3; j++) { q[i + j] = b.color[j] * f; q[i + 3 + j] = 0; } n++; return true; });
    this.gB.setDrawRange(0, n * 2); if (n) this.gB.attributes.position.needsUpdate = this.gB.attributes.color.needsUpdate = true; this.trazas.visible = n > 0;
  }
  limpiar() { for (const c of [...this.L]) if (c.o) this.s.remove(c.o); for (const c of this.L) if (c.cable) this.s.remove(c.cable); this.L = []; this.balas = []; this.enPiso = []; this.gB.setDrawRange(0, 0); }
}
