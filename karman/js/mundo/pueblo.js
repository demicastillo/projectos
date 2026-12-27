// El pueblo de Villa Kármán y el puerto del lago. Van en la franja que se ve al pasar volando.
import * as THREE from 'three';
import { caja, tubo } from '../modelos/formas.js';
import { pinta, unirColor } from './aeropuerto.js';
import { PUEBLO, PUERTO, altura } from './relieve.js';
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, PAREDES = [0xe5e0d0, 0xd8c39a, 0xb9c4b8, 0xc9a08a, 0xe9dfc2, 0x9fb0b4, 0xd4b06a], TECHOS = [0xa03a22, 0x7a2516, 0x5c665e, 0x3f5a52, 0x8a4a2a];

function casa(L, V, x, y, z, w, h, d, r) {
  const t = TECHOS[(r() * 5) | 0]; L.push(pinta(caja(x, y + h / 2 - .5, z, w, h + 1, d), PAREDES[(r() * 7) | 0]));
  const alto = d * (.32 + r() * .22), s = new THREE.Shape(); s.moveTo(-d / 2 - .45, 0); s.lineTo(0, alto); s.lineTo(d / 2 + .45, 0); s.lineTo(d / 2 + .45, -.18); s.lineTo(-d / 2 - .45, -.18); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w + .8, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - w / 2 - .4, y + h, z); g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); L.push(pinta(g, t));
  L.push(pinta(caja(x + w * .28, y + h + alto * .9, z - d * .1, .7, 1.7, .7), 0x7a4a36)); const n = Math.max(2, (w / 3) | 0); const puerta = (r() * n) | 0;
  for (let i = 0; i < n; i++) { const u = x - w / 2 + (i + .5) * w / n; if (i === puerta) { L.push(pinta(caja(u, y + 1.05, z + d / 2 + .04, 1, 2.1, .08), [0x54331f, 0x2f4a3c, 0x7a2516][(r() * 3) | 0])); } else { L.push(pinta(caja(u, y + h * .55, z + d / 2 + .03, 1.35, 1.35, .05), 0xf1ead8)); (r() < .7 ? V : L).push(pinta(caja(u, y + h * .55, z + d / 2 + .07, 1.05, 1.05, .05), r() < .7 ? 0xffc978 : 0x22333a)); } }
}
const alamo = (L, x, y, z, h, r) => { const g = new THREE.SphereGeometry(1, 9, 9); g.scale(h * .13, h * .5, h * .13); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (r() - .5) * .28; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); g.translate(x, y + h * .56, z); L.push(pinta(g, [0xa8932c, 0x8f8a30, 0xb8902a, 0x6f7a34][(r() * 4) | 0]), pinta(tubo([x, y, z], [x, y + h * .3, z], .22, .16, 5), 0x4d3d2c)); };

export function ponerPueblo(escena, mat, noche) {
  const r = azar(4411), g = new THREE.Group(), L = [], V = [], x0 = PUEBLO.x0, X = (v) => v - x0; g.position.x = x0; escena.add(g); const Y = (x, z) => altura(x, z, 6);
  const C = (x, z, w, h, d) => casa(L, V, X(x), Y(x, z), z, w, h, d, r);
  // Tres hileras de casas a lo largo de las calles, con la plaza al medio
  for (const [z, paso, sal] of [[-58, 21, 0], [-104, 23, 9], [-152, 26, 4], [-206, 34, 14]]) for (let x = 2900 + sal; x < 4200; x += paso * (.85 + r() * .4)) { if (x > 3470 && x < 3610 && z > -190) continue; if (r() < .1) { alamo(L, X(x), Y(x, z), z, 9 + r() * 6, r); continue; } C(x, z - r() * 5, 8.5 + r() * 5, 2.9 + (r() < .16 ? 2.6 : r() * .5), 6.5 + r() * 2.5); if (r() < .45) alamo(L, X(x + paso * .45), Y(x, z - 9), z - 10 - r() * 5, 7 + r() * 7, r); }
  // Calles de ripio
  for (const z of [-42, -84, -130, -180]) { const q = new THREE.PlaneGeometry(1330, 8, 60, 1); q.rotateX(-Math.PI / 2); q.translate(X(3550), .16, z); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Y(p.getX(i) + x0, p.getZ(i)) + .22); L.push(pinta(q, 0x7d7262)); }
  // Iglesia, escuela, almacén, cuartel de bomberos y tanque de agua
  { const x = X(3540), z = -168, y = Y(3540, z); L.push(pinta(caja(x, y + 4, z, 13, 8, 24), 0xeee8d8), pinta(caja(x, y + 7, z + 14, 6, 15, 6), 0xeee8d8)); const c = new THREE.ConeGeometry(4.3, 9, 4); c.rotateY(Math.PI / 4); c.translate(x, y + 19, z + 14); L.push(pinta(c, 0x3f5a52), pinta(caja(x, y + 25, z + 14, .16, 3, .16), 0x222222), pinta(caja(x, y + 25.4, z + 14, 1.4, .16, .16), 0x222222), pinta(caja(x, y + 1.7, z + 17.05, 2, 3.4, .1), 0x54331f)); const s = new THREE.CylinderGeometry(9.2, 9.2, 25, 3); s.rotateX(Math.PI / 2); s.scale(1, .42, 1); s.translate(x, y + 9.4, z); L.push(pinta(s, 0x7a2516)); for (const w of [4.5, 9.5]) V.push(pinta(caja(x, y + w, z + 17.06, .9, 2, .08), 0xffc978)); }
  { const x = X(3320), z = -150, y = Y(3320, z); L.push(pinta(caja(x, y + 2.4, z, 44, 4.8, 10), 0xeee8d8), pinta(caja(x, y + 5, z, 46, .5, 12), 0x7a2516)); for (let i = 0; i < 8; i++) V.push(pinta(caja(x - 18 + i * 5.1, y + 2.6, z + 5.06, 3, 1.9, .08), 0xffc978)); L.push(pinta(tubo([x - 26, y, z + 12], [x - 26, y + 10, z + 12], .1, .06, 6), 0xe6e2d6), pinta(caja(x - 24.6, y + 9.2, z + 12, 2.8, .55, .04), 0x74acdf), pinta(caja(x - 24.6, y + 8.65, z + 12, 2.8, .55, .04), 0xf4f1e6), pinta(caja(x - 24.6, y + 8.1, z + 12, 2.8, .55, .04), 0x74acdf)); }
  { const x = X(3760), z = -92, y = Y(3760, z); L.push(pinta(caja(x, y + 3, z, 26, 6, 13), 0xc9a08a), pinta(caja(x, y + 6.8, z + 6.4, 26, 1.8, .3), 0xb3200e), pinta(caja(x - 6, y + 2, z + 6.6, 5, 4, .1), 0x7a2516), pinta(caja(x + 5, y + 2, z + 6.6, 5, 4, .1), 0x7a2516)); }
  { const x = X(4090), z = -230, y = Y(4090, z); const t = new THREE.CylinderGeometry(4, 4, 5, 18); t.translate(x, y + 17, z); const c = new THREE.ConeGeometry(4.4, 1.8, 18); c.translate(x, y + 20.4, z); L.push(pinta(t, 0xb9b2a0), pinta(c, 0x7a2516)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.push(pinta(tubo([x + a * 3.6, y, z + b * 3.6], [x + a * 2.6, y + 14.6, z + b * 2.6], .18, .15, 5), 0x6b6a64)); }
  // Plaza: canteros, monumento, bancos y álamos
  for (let i = 0; i < 16; i++) alamo(L, X(3480 + (i % 8) * 17), Y(3480, -70 - (i >> 3) * 44), -70 - (i >> 3) * 44, 8 + r() * 5, r); L.push(pinta(caja(X(3540), Y(3540, -92) + 1.4, -92, 3, 2.8, 3), 0xb9b2a0), pinta(caja(X(3540), Y(3540, -92) + 4.4, -92, 1.2, 3.4, 1.2), 0xb9b2a0));
  // Hilera de postes hasta la base, autos y leña
  for (let i = 0; i < 40; i++) { const x = 2150 + i * 52, y = Y(x, -34); L.push(pinta(tubo([X(x), y, -34], [X(x), y + 7.6, -34], .13, .09, 5), 0x5d4a35), pinta(caja(X(x), y + 7, -34, .1, .1, 1.6), 0x5d4a35)); for (const s of [-.65, .65]) L.push(pinta(tubo([X(x), y + 7.1, -34 + s], [X(x + 52), Y(x + 52, -34) + 7.1, -34 + s], .018, .018, 3), 0x2a2a2a)); }
  for (let i = 0; i < 15; i++) { const x = 2920 + r() * 1240, z = [-40, -82, -128][(r() * 3) | 0], y = Y(x, z) + .22, c = [0x2f4a5c, 0x7a2516, 0x3f4a2c, 0xc9b98a, 0x1d2022][(r() * 5) | 0]; L.push(pinta(caja(X(x), y + .7, z, 4.2, .7, 1.7), c), pinta(caja(X(x) - .2, y + 1.3, z, 2.2, .6, 1.5), 0x24343a)); for (const q of [-1.3, 1.3]) { const w = new THREE.CylinderGeometry(.34, .34, 1.8, 10); w.rotateX(Math.PI / 2); w.translate(X(x) + q, y + .34, z); L.push(pinta(w, 0x17171a)); } }
  const m = new THREE.Mesh(unirColor(L), mat); m.receiveShadow = true; g.add(m);
  const mv = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), v = new THREE.Mesh(unirColor(V), mv); g.add(v);
  // Puerto: muelle de madera, galpón y lanchas
  const q = new THREE.Group(), K = []; q.position.x = PUERTO; escena.add(q); const yp = -6.6; for (let i = 0; i < 26; i++) { K.push(pinta(caja(-i * 3.2 - 1, yp, -34, 3.1, .18, 5), i % 3 ? 0x7d6a50 : 0x6c5a42)); if (i % 2) for (const s of [-2.2, 2.2]) K.push(pinta(tubo([-i * 3.2, yp - 5, -34 + s], [-i * 3.2, yp + .9, -34 + s], .16, .16, 5), 0x4d3d2c)); }
  for (const [x, z, c] of [[-34, -27, 0xb3200e], [-58, -42, 0x3e5a72], [-72, -26, 0xe5e0d0]]) { const b = new THREE.CylinderGeometry(1, .55, 1, 4, 1); b.rotateY(Math.PI / 4); b.scale(5, 1.2, 1.7); b.translate(x, -8.5, z); K.push(pinta(b, c), pinta(caja(x - 1, -7.2, z, 2.4, 1.5, 1.6), 0xe5e0d0)); }
  { const y = altura(PUERTO + 40, -60, 6); K.push(pinta(caja(40, y + 2.5, -60, 22, 5.6, 11), 0x9aa19a), pinta(caja(40, y + 5.5, -60, 23, .5, 12), 0x7a2516), pinta(caja(34, y + 1.8, -54.4, 6, 3.8, .1), 0x4a4d42)); }
  const mp = new THREE.Mesh(unirColor(K), mat); q.add(mp); return { ventanas: mv, casas: g, puerto: q };
}
